import { DASHBOARD_LIMITS, LEAD_EXPORT, TIME_ZONE_OFFSET } from "@/constants";
import {
  ERROR_CODES,
  FOLLOW_UP_CHANNEL_LABELS,
  HTTP_STATUS,
  LEAD_STATUSES,
  LEAD_STATUS_LABELS,
  type LeadStatus,
} from "@/constants/enum";
import { PHONE_LIKE, PHONE_SEPARATORS, toLikePattern } from "@/constants/regex";
import { addDays, formatFullDateTime, startOfDay, toLocalDate } from "@/lib/date";
import { AppError } from "@/lib/errors";
import { clampPage, pageRange, toCsv } from "@/lib/utils";
import { LEAD_CSV_HEADINGS, LEAD_RESPONSES, VALIDATION_MESSAGES } from "@/messages";
import { findAdminNames } from "@/modules/auth/auth.service";
import { findCourse } from "@/modules/courses/courses.service";
import type {
  FollowUpInput,
  Lead,
  LeadDetail,
  LeadDetailsInput,
  LeadListQuery,
  LeadRow,
} from "@/constants/schema";
import * as repository from "./leads.repository";

const DAYS_BACK = { "7d": 6, "30d": 29, "90d": 89 } as const;

/** Number of leads per status tab, and of all of them. */
export type LeadCounts = Record<LeadStatus | "ALL", number>;

export type LeadPage = {
  leads: Lead[];
  counts: LeadCounts;
  total: number;
  page: number;
  pageSize: number;
};

/** First and last day (both included) that the date filter covers. */
function toDays({ range, from, to }: LeadListQuery, today: string) {
  if (range === "custom") return { first: from, last: to };
  const first = range === "month" ? `${today.slice(0, 8)}01` : addDays(today, -DAYS_BACK[range]);
  return { first, last: today };
}

/** Turns the URL filters into what the queries compare against. */
function toFilters(query: LeadListQuery, now: Date): repository.LeadFilters {
  const { first, last } = toDays(query, toLocalDate(now));
  // Phones are stored without spaces, however they were typed.
  const text = PHONE_LIKE.test(query.q) ? query.q.replace(PHONE_SEPARATORS, "") : query.q;
  return {
    pattern: toLikePattern(text),
    courseId: query.course ?? null,
    from: first ? startOfDay(first).toISOString() : null,
    to: last ? startOfDay(addDays(last, 1)).toISOString() : null,
  };
}

/** A database row as the list sees it; internal columns are left out. */
function toLead(row: LeadRow): Lead {
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    email: row.email,
    courseId: row.course_id,
    courseName: row.course_interest_label,
    targetYear: row.target_year,
    message: row.message,
    status: row.status,
    noteCount: row.notes.length,
    receivedAt: row.received_at,
  };
}

/** A row as the drawer sees it, with note authors by name. */
function toLeadDetail(row: LeadRow, authorNames: Map<string, string>): LeadDetail {
  const { follow_up_at: at, follow_up_channel: channel, follow_up_note: note } = row;
  return {
    ...toLead(row),
    // Stored in the order they were written; shown newest first.
    notes: [...row.notes].reverse().map((entry) => ({
      id: entry.id,
      body: entry.body,
      authorName: authorNames.get(entry.author_id ?? "") ?? null,
      createdAt: entry.created_at,
    })),
    followUp: at ? { at, channel, note } : null,
  };
}

function findPage(
  filters: repository.LeadFilters,
  status: LeadStatus | null,
  page: number,
  pageSize: number,
): Promise<LeadRow[]> {
  return repository.findLeads(filters, status, pageRange(page, pageSize));
}

const missing = () =>
  new AppError(ERROR_CODES.notFound, LEAD_RESPONSES.notFound, HTTP_STATUS.notFound);

function invalidField(field: string, message: string): AppError {
  const fields = { [field]: message };
  return new AppError(ERROR_CODES.validation, message, HTTP_STATUS.badRequest, fields);
}

async function countByStatus(filters: repository.LeadFilters): Promise<LeadCounts> {
  const rows = await repository.countLeadsByStatus(filters);
  const counts = { ALL: 0 } as LeadCounts;
  LEAD_STATUSES.forEach((status) => (counts[status] = 0));
  rows.forEach(({ status, total }) => {
    counts[status] = total;
    counts.ALL += total;
  });
  return counts;
}

/** One page of the leads list with the counts for its tabs. */
export async function listLeads(query: LeadListQuery, now = new Date()): Promise<LeadPage> {
  const filters = toFilters(query, now);
  const { pageSize } = query;
  const status = query.status ?? null;
  // Asked for together, so the list costs one wait on the database instead of two.
  const [counts, requested] = await Promise.all([
    countByStatus(filters),
    findPage(filters, status, query.page, pageSize),
  ]);
  const total = counts[query.status ?? "ALL"];
  const page = clampPage(query.page, total, pageSize);
  const isRequested = page === query.page || !total;
  const rows = isRequested ? requested : await findPage(filters, status, page, pageSize);
  return { leads: rows.map(toLead), counts, total, page, pageSize };
}

/** One lead with its notes. */
export async function getLead(id: string): Promise<LeadDetail> {
  const [row] = await repository.findLeadsByIds([id]);
  if (!row) throw missing();
  const authors = row.notes.flatMap((note) => (note.author_id ? [note.author_id] : []));
  return toLeadDetail(row, await findAdminNames([...new Set(authors)]));
}

/** The course name kept on the lead, so it survives the course being deleted. */
async function courseLabel(courseId: string): Promise<string> {
  const course = await findCourse(courseId);
  if (!course) throw invalidField("courseId", LEAD_RESPONSES.courseNotFound);
  return course.name;
}

/** Saves the basic details form. */
export async function updateLeadDetails(
  id: string,
  input: LeadDetailsInput,
  adminId: string,
): Promise<void> {
  const patch: Record<string, unknown> = {
    full_name: input.fullName,
    phone: input.phone,
    email: input.email,
    course_id: input.courseId,
    target_year: input.targetYear,
    updated_by: adminId,
  };
  // With no course chosen the stored label stays: it may name a course deleted since.
  if (input.courseId) patch.course_interest_label = await courseLabel(input.courseId);
  if (!(await repository.updateLead(id, patch))) throw missing();
}

/** Moves leads to a status and returns how many changed. */
export async function setLeadsStatus(
  ids: string[],
  status: LeadStatus,
  adminId: string,
): Promise<number> {
  const changed = await repository.updateLeadsStatus(ids, status, adminId);
  if (!changed) throw missing();
  return changed;
}

/** Deletes leads for good and returns how many there were. */
export async function removeLeads(ids: string[]): Promise<number> {
  const removed = await repository.deleteLeads(ids);
  if (!removed) throw missing();
  return removed;
}

/** Adds an internal note, visible only to staff. */
export async function addNote(id: string, body: string, adminId: string): Promise<void> {
  if (!(await repository.appendLeadNote(id, adminId, body))) throw missing();
}

/** Sets the follow-up, moves the lead to Follow-up and records it in the activity. */
export async function scheduleFollowUp(
  id: string,
  input: FollowUpInput,
  adminId: string,
  now = new Date(),
): Promise<void> {
  const instant = new Date(`${input.date}T${input.time}:00${TIME_ZONE_OFFSET}`);
  if (instant <= now) throw invalidField("time", VALIDATION_MESSAGES.followUpPast);
  const at = instant.toISOString();
  const activity = LEAD_RESPONSES.followUpActivity(
    FOLLOW_UP_CHANNEL_LABELS[input.channel],
    formatFullDateTime(at),
    input.note,
  );
  const followUp = { at, channel: input.channel, note: input.note, activity };
  if (!(await repository.saveFollowUp(id, adminId, followUp))) throw missing();
}

const NO_FILTERS = { pattern: null, courseId: null, from: null, to: null };

/** Leads per status, received between two instants; null means "no limit". */
export const countLeads = (from: string | null, to: string | null) =>
  countByStatus({ ...NO_FILTERS, from, to });

/** The latest enquiries. */
export async function findRecentLeads(): Promise<Lead[]> {
  const range = { from: 0, to: DASHBOARD_LIMITS.recentLeads - 1 };
  return (await repository.findLeads(NO_FILTERS, null, range)).map(toLead);
}

export type DueFollowUp = Lead & {
  dueAt: string;
  channel: LeadRow["follow_up_channel"];
  followUpNote: string | null;
};

/** Follow-ups due today or earlier: the first few and how many there are. */
export async function findDueFollowUps(now = new Date()) {
  const tomorrow = startOfDay(addDays(toLocalDate(now), 1)).toISOString();
  const { rows, total } = await repository.findDueFollowUps(tomorrow, DASHBOARD_LIMITS.followUps);
  const followUps: DueFollowUp[] = rows.map((row) => ({
    ...toLead(row),
    // The query only returns leads with a time.
    dueAt: row.follow_up_at as string,
    channel: row.follow_up_channel,
    followUpNote: row.follow_up_note,
  }));
  return { followUps, total };
}

/** The newest leads of the last days, for a download with nothing ticked. */
function findExportRows(now: Date): Promise<LeadRow[]> {
  const from = startOfDay(addDays(toLocalDate(now), 1 - LEAD_EXPORT.days)).toISOString();
  return repository.findLeads({ ...NO_FILTERS, from }, null, {
    from: 0,
    to: LEAD_EXPORT.maxRows - 1,
  });
}

/** The chosen leads, or else the recent ones, as a CSV file. */
export async function exportLeads(ids?: string[], now = new Date()): Promise<string> {
  const rows = ids ? await repository.findLeadsByIds(ids) : await findExportRows(now);
  const cells = rows.map((row) => [
    row.full_name,
    row.phone,
    row.email ?? "",
    row.course_interest_label ?? "",
    row.target_year?.toString() ?? "",
    LEAD_STATUS_LABELS[row.status],
    formatFullDateTime(row.received_at),
    row.message ?? "",
  ]);
  return toCsv(LEAD_CSV_HEADINGS, cells);
}
