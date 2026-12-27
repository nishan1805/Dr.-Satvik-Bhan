// The numbers of the dashboard and the "Needs attention" list.
import { DASHBOARD_LIMITS } from "@/constants";
import { BANNERS_PATH, BATCHES_PATH, editBatchPath, leadsReceivedPath } from "@/constants/paths";
import type { TrendQuery } from "@/constants/schema-dashboard";
import { addDays, formatDay, startOfDay, toLocalDate } from "@/lib/date";
import { ATTENTION_MESSAGES as TEXT, BATCHES_MESSAGES } from "@/messages";
import { listHeroSchedule } from "@/modules/banners/banners.service";
import { countActiveBatches, listStartedBatches } from "@/modules/batches/batches.service";
import { countLeads, findDueFollowUps } from "@/modules/leads/leads.service";
import * as repository from "./dashboard.repository";

const DAY_MS = 86_400_000;

/** Lead totals by day between two days, both included. */
async function readDays(first: string, last: string): Promise<Map<string, number>> {
  const rows = await repository.countLeadsPerDay(
    startOfDay(first).toISOString(),
    startOfDay(addDays(last, 1)).toISOString(),
  );
  return new Map(rows.map((row) => [row.day, row.total]));
}

const daysFrom = (first: string, count: number) =>
  Array.from({ length: count }, (_, index) => addDays(first, index));

const sum = (days: string[], totals: Map<string, number>) =>
  days.reduce((total, day) => total + (totals.get(day) ?? 0), 0);

/** The four cards. The week is compared with the same days of the week before. */
export async function getSummary(now = new Date()) {
  const today = toLocalDate(now);
  // 0 for Monday.
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const monday = addDays(today, -weekday);
  const [totals, leads, batches] = await Promise.all([
    readDays(addDays(monday, -7), today),
    countLeads(null, null),
    countActiveBatches(),
  ]);
  return {
    today: totals.get(today) ?? 0,
    yesterday: totals.get(addDays(today, -1)) ?? 0,
    week: sum(daysFrom(monday, weekday + 1), totals),
    lastWeek: sum(daysFrom(addDays(monday, -7), weekday + 1), totals),
    batches,
    contact: { fresh: leads.NEW, followUp: leads.FOLLOW_UP },
  };
}
export type Summary = Awaited<ReturnType<typeof getSummary>>;

/** First and last day of the chart; an unfinished custom range shows the last 7 days. */
function toSpan({ range, from, to }: TrendQuery, today: string) {
  const isCustom = range === "custom" && from && to && from <= to && from <= today;
  if (!isCustom) return { first: addDays(today, range === "30d" ? -29 : -6), last: today };
  const last = to > today ? today : to;
  const earliest = addDays(last, 1 - DASHBOARD_LIMITS.maxTrendDays);
  return { first: from < earliest ? earliest : from, last };
}

/** Leads per day for the chosen range, days without any included. */
export async function getTrend(query: TrendQuery, now = new Date()) {
  const { first, last } = toSpan(query, toLocalDate(now));
  const totals = await readDays(first, last);
  const length = Math.round((startOfDay(last).getTime() - startOfDay(first).getTime()) / DAY_MS);
  const points = daysFrom(first, length + 1).map((day) => ({ day, total: totals.get(day) ?? 0 }));
  return { first, last, points };
}
export type Trend = Awaited<ReturnType<typeof getTrend>>;

/** The first day of the period the course and status widgets count. */
const periodStart = (now: Date) =>
  startOfDay(addDays(toLocalDate(now), 1 - DASHBOARD_LIMITS.periodDays)).toISOString();

export async function getCourseEnquiries(now = new Date()) {
  const rows = await repository.countLeadsPerCourse(periodStart(now), DASHBOARD_LIMITS.topCourses);
  return rows.map((row) => ({ courseId: row.course_id, name: row.name, total: row.total }));
}

export const getLeadStatus = (now = new Date()) => countLeads(periodStart(now), null);

export type AttentionItem = { id: string; title: string; detail: string; href: string };

function leadItems(followUps: number, stale: number, staleDay: string): AttentionItem[] {
  const items = [
    followUps && {
      id: "follow-ups",
      title: TEXT.followUps(followUps),
      detail: TEXT.followUpsDetail,
      href: leadsReceivedPath("FOLLOW_UP"),
    },
    stale && {
      id: "stale-leads",
      title: TEXT.staleLeads(stale),
      detail: TEXT.staleLeadsDetail(DASHBOARD_LIMITS.staleLeadDays),
      href: leadsReceivedPath("NEW", staleDay),
    },
  ];
  return items.filter((item): item is AttentionItem => Boolean(item));
}

type HeroBanner = Awaited<ReturnType<typeof listHeroSchedule>>[number];

/** No live home banner, or the live one ends soon with nothing to take its place. */
function bannerItems(schedule: HeroBanner[], today: string): AttentionItem[] {
  const live = schedule.find(({ startsOn }) => !startsOn || startsOn <= today);
  const item = { id: "home-banner", href: BANNERS_PATH };
  if (!live) return [{ ...item, title: TEXT.noBanner, detail: TEXT.noBannerDetail }];
  const { endsOn, name } = live;
  if (!endsOn || endsOn > addDays(today, DASHBOARD_LIMITS.bannerEndingDays)) return [];
  const dayAfter = addDays(endsOn, 1);
  const isFollowed = schedule.some(
    ({ startsOn }) => startsOn && startsOn > today && startsOn <= dayAfter,
  );
  if (isFollowed) return [];
  const title = TEXT.bannerEnds(formatDay(endsOn));
  return [{ ...item, title, detail: TEXT.bannerEndsDetail(name) }];
}

/** One row per started batch, and one that counts those not listed. */
function startedItems(
  { batches, total }: Awaited<ReturnType<typeof listStartedBatches>>,
  today: string,
): AttentionItem[] {
  const items = batches.map((batch) => ({
    id: `batch-${batch.id}`,
    title: `${batch.courseName ?? BATCHES_MESSAGES.courseDeleted} · ${batch.name}`,
    detail: TEXT.batchStarted(formatDay(batch.startDate ?? today)),
    href: editBatchPath(batch.id),
  }));
  const more = total - batches.length;
  if (more <= 0) return items;
  const href = `${BATCHES_PATH}?status=UPCOMING`;
  const rest = { id: "more-batches", title: TEXT.moreBatches(more), href };
  return [...items, { ...rest, detail: TEXT.moreBatchesDetail }];
}

/** Everything waiting for the admin. An item goes away once its problem is fixed. */
export async function getAttention(now = new Date()): Promise<AttentionItem[]> {
  const today = toLocalDate(now);
  // Counted by whole days, so the Leads list's date filter shows exactly these leads.
  const staleDay = addDays(today, -DASHBOARD_LIMITS.staleLeadDays);
  const [due, older, started, schedule] = await Promise.all([
    findDueFollowUps(now),
    countLeads(null, startOfDay(addDays(staleDay, 1)).toISOString()),
    listStartedBatches(today),
    listHeroSchedule(today),
  ]);
  return [
    ...leadItems(due.total, older.NEW, staleDay),
    ...startedItems(started, today),
    ...bannerItems(schedule, today),
  ];
}
