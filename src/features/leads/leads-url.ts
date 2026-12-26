import { DEFAULT_PAGE_SIZE, FIRST_PAGE_NUMBER } from "@/constants";
import { LEADS_PATH } from "@/constants/paths";
import type { LeadListQuery } from "@/constants/schema";

const DEFAULTS: Partial<Record<keyof LeadListQuery, unknown>> = {
  page: FIRST_PAGE_NUMBER,
  pageSize: DEFAULT_PAGE_SIZE,
  range: "30d",
  q: "",
};

/** The list URL with some filters changed. Changing a filter goes back to the first page. */
export function leadsHref(query: LeadListQuery, patch: Partial<LeadListQuery> = {}): string {
  const next = { ...query, page: FIRST_PAGE_NUMBER, ...patch };
  const params = new URLSearchParams();
  Object.entries(next).forEach(([key, value]) => {
    const isDefault = value === DEFAULTS[key as keyof LeadListQuery];
    if (value !== undefined && !isDefault) params.set(key, String(value));
  });
  return params.size ? `${LEADS_PATH}?${params}` : LEADS_PATH;
}
