import { DASHBOARD_PATH } from "@/constants/paths";
import type { TrendQuery } from "@/constants/schema-dashboard";
import { listHref } from "@/lib/utils";

/** The dashboard with a trend range; the dates only matter for a custom one. */
export function trendHref({ range, from, to }: TrendQuery): string {
  const dates = range === "custom" ? { from, to } : {};
  return listHref(DASHBOARD_PATH, { range, ...dates }, { range: "7d" });
}
