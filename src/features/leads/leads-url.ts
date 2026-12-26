import { DEFAULT_PAGE_SIZE, FIRST_PAGE_NUMBER } from "@/constants";
import { LEADS_PATH } from "@/constants/paths";
import type { LeadListQuery } from "@/constants/schema";
import { listHref } from "@/lib/utils";

const DEFAULTS: Record<string, unknown> = {
  page: FIRST_PAGE_NUMBER,
  pageSize: DEFAULT_PAGE_SIZE,
  range: "30d",
  q: "",
};

/** The list URL with some filters changed. Changing a filter goes back to the first page. */
export function leadsHref(query: LeadListQuery, patch: Partial<LeadListQuery> = {}): string {
  return listHref(LEADS_PATH, { ...query, page: FIRST_PAGE_NUMBER, ...patch }, DEFAULTS);
}
