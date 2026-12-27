import { Card, EmptyState, StatusTabs } from "@/components";
import { DASHBOARD_LIMITS } from "@/constants";
import { TREND_RANGES, TREND_RANGE_LABELS } from "@/constants/enum";
import type { TrendQuery } from "@/constants/schema-dashboard";
import { formatDay } from "@/lib/date";
import { DASHBOARD_MESSAGES } from "@/messages";
import type { Trend } from "@/modules/dashboard/dashboard.service";
import { trendHref } from "../dashboard-url";
import { TrendChart } from "./trend-chart";
import { TrendDates } from "./trend-dates";

const TEXT = DASHBOARD_MESSAGES.trend;

/** The enquiry chart with its range tabs. */
export function TrendCard({ query, trend }: { query: TrendQuery; trend: Trend }) {
  const tabs = TREND_RANGES.map((range) => ({
    label: TREND_RANGE_LABELS[range],
    href: trendHref({ range, from: query.from, to: query.to }),
    isActive: query.range === range,
  }));
  const hasData = trend.points.some((point) => point.total > 0);
  return (
    <Card
      title={TEXT.title}
      hint={`${formatDay(trend.first)} – ${formatDay(trend.last)}`}
      action={<StatusTabs label={TEXT.ranges} tabs={tabs} />}
    >
      {query.range === "custom" && (
        <div className="flex flex-wrap items-center gap-2.5">
          <TrendDates query={query} />
          <p className="text-xs text-subtle">{TEXT.limit(DASHBOARD_LIMITS.maxTrendDays)}</p>
        </div>
      )}
      {hasData ? (
        <TrendChart points={trend.points} />
      ) : (
        <EmptyState icon="chart" title={TEXT.noneTitle} message={TEXT.none} />
      )}
    </Card>
  );
}
