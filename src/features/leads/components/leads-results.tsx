import { StatusTabs } from "@/components";
import { LEAD_STATUSES, LEAD_STATUS_LABELS } from "@/constants/enum";
import { LEADS_MESSAGES } from "@/messages";
import type { LeadCounts, LeadPage } from "@/modules/leads/leads.service";
import type { LeadListQuery } from "@/constants/schema";
import { leadsHref } from "../leads-url";
import { LeadsBoard } from "./leads-board";

/** The status tabs. Without `counts` they show while the numbers load. */
export function LeadsTabs({ query, counts }: { query: LeadListQuery; counts?: LeadCounts }) {
  const tabs = [undefined, ...LEAD_STATUSES].map((status) => ({
    label: status ? LEAD_STATUS_LABELS[status] : LEADS_MESSAGES.all,
    count: counts?.[status ?? "ALL"],
    href: leadsHref(query, { status }),
    isActive: query.status === status,
  }));
  return <StatusTabs label={LEADS_MESSAGES.statusFilter} tabs={tabs} />;
}

// Server components that wait for the list, so the page can show a skeleton meanwhile.

export async function CountedTabs({
  query,
  data,
}: {
  query: LeadListQuery;
  data: Promise<LeadPage>;
}) {
  return <LeadsTabs query={query} counts={(await data).counts} />;
}

export async function LeadsList({
  query,
  data,
  now,
}: {
  query: LeadListQuery;
  data: Promise<LeadPage>;
  now: number;
}) {
  return <LeadsBoard data={await data} query={query} now={now} />;
}
