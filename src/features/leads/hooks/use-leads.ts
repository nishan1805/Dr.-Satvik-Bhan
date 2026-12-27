"use client";

import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants";
import { LEADS_API } from "@/constants/paths";
import type { LeadDetail, LeadListQuery } from "@/constants/schema";
import { apiGet } from "@/lib/api-client";
import { useApiAction, useListFilters } from "@/lib/use-list";
import { leadsHref } from "../leads-url";

const LEAD_KEYS = [QUERY_KEYS.lead, QUERY_KEYS.courseOptions];

export function useLeadsFilters(query: LeadListQuery) {
  return useListFilters((patch: Partial<LeadListQuery>) => leadsHref(query, patch));
}

export function useLeadAction({ inForm = false } = {}) {
  return useApiAction({ inForm, queryKeys: LEAD_KEYS });
}

/** One lead with its notes, for the drawer. */
export function useLeadDetail(id: string) {
  const { data } = useQuery({
    queryKey: [QUERY_KEYS.lead, id],
    queryFn: () => apiGet<LeadDetail>(LEADS_API.lead(id)),
  });
  return {
    lead: data?.ok ? data.data : undefined,
    errorMessage: data && !data.ok ? data.message : undefined,
  };
}
