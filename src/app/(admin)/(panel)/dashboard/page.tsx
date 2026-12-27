import type { Metadata } from "next";
import { Card, PageHeader } from "@/components";
import { trendQuerySchema, type TrendQuery } from "@/constants/schema-dashboard";
import { AttentionList } from "@/features/dashboard/components/attention";
import { HeaderActions } from "@/features/dashboard/components/header-actions";
import {
  CourseEnquiries,
  LeadStatusSummary,
  UpcomingBatches,
} from "@/features/dashboard/components/info-cards";
import { FollowUps, RecentLeads } from "@/features/dashboard/components/lead-cards";
import { SummaryCards } from "@/features/dashboard/components/summary-cards";
import { TrendCard } from "@/features/dashboard/components/trend-card";
import { Widget } from "@/features/dashboard/components/widget";
import { formatDay, formatWeekday, toLocalDate } from "@/lib/date";
import { ATTENTION_MESSAGES, DASHBOARD_MESSAGES as TEXT } from "@/messages";
import { listUpcomingBatches } from "@/modules/batches/batches.service";
import * as dashboard from "@/modules/dashboard/dashboard.service";
import { findDueFollowUps, findRecentLeads } from "@/modules/leads/leads.service";

export const metadata: Metadata = { title: TEXT.title };

/** The trend and what needs attention, then follow-ups and the next batches. */
function MiddleRows({ query, now }: { query: TrendQuery; now: Date }) {
  const today = toLocalDate(now);
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <div className="grid min-w-0 xl:col-span-2">
        <Widget title={TEXT.trend.title} load={dashboard.getTrend(query, now)} height="h-96">
          {(trend) => <TrendCard query={query} trend={trend} />}
        </Widget>
      </div>
      <Widget title={ATTENTION_MESSAGES.title} load={dashboard.getAttention(now)}>
        {(items) => (
          <Card
            title={`${ATTENTION_MESSAGES.title}${items.length ? ` (${items.length})` : ""}`}
            hint={ATTENTION_MESSAGES.hint}
          >
            <AttentionList items={items} />
          </Card>
        )}
      </Widget>
      <div className="grid min-w-0 xl:col-span-2">
        <Widget title={TEXT.followUps.title} load={findDueFollowUps(now)}>
          {(due) => <FollowUps {...due} now={now.getTime()} />}
        </Widget>
      </div>
      <Widget title={TEXT.batches.title} load={listUpcomingBatches(today)}>
        {(batches) => <UpcomingBatches batches={batches} />}
      </Widget>
    </div>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = trendQuerySchema.parse(await searchParams);
  const now = new Date();
  const today = toLocalDate(now);
  return (
    <main className="flex flex-col gap-4 p-4 pb-24 sm:p-8 sm:pb-24">
      <PageHeader
        title={TEXT.title}
        intro={`${formatWeekday(today)}, ${formatDay(today)}`}
        action={<HeaderActions loadedAt={now.getTime()} />}
      />
      <Widget title={TEXT.summary} load={dashboard.getSummary(now)} height="h-36">
        {(summary) => <SummaryCards summary={summary} />}
      </Widget>
      <MiddleRows query={query} now={now} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Widget title={TEXT.courses.title} load={dashboard.getCourseEnquiries(now)}>
          {(courses) => <CourseEnquiries courses={courses} />}
        </Widget>
        <Widget title={TEXT.status.title} load={dashboard.getLeadStatus(now)}>
          {(counts) => <LeadStatusSummary counts={counts} />}
        </Widget>
      </div>
      <Widget title={TEXT.recent.title} load={findRecentLeads()}>
        {(leads) => <RecentLeads leads={leads} now={now.getTime()} />}
      </Widget>
    </main>
  );
}
