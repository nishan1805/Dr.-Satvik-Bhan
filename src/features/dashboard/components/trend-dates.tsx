"use client";

import { DatePicker } from "@/components";
import type { TrendQuery } from "@/constants/schema-dashboard";
import { useListFilters } from "@/lib/use-list";
import { DASHBOARD_MESSAGES } from "@/messages";
import { trendHref } from "../dashboard-url";

const TEXT = DASHBOARD_MESSAGES.trend;

/** The two days of a custom range, kept in the URL. */
export function TrendDates({ query }: { query: TrendQuery }) {
  const { setFilters } = useListFilters((patch: Partial<TrendQuery>) =>
    trendHref({ ...query, ...patch }),
  );
  return (
    <>
      <DatePicker
        variant="filter"
        clearable
        label={TEXT.from}
        value={query.from}
        onChange={(from) => setFilters({ from })}
      />
      <DatePicker
        variant="filter"
        clearable
        label={TEXT.to}
        value={query.to}
        min={query.from}
        onChange={(to) => setFilters({ to })}
      />
    </>
  );
}
