"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { QUERY_KEYS, SEARCH_DEBOUNCE_MS } from "@/constants";
import { COURSES_API, LEADS_API } from "@/constants/paths";
import type { CourseOption, LeadDetail, LeadListQuery } from "@/constants/schema";
import { apiGet, apiGetList } from "@/lib/api-client";
import { useApiAction, useDebouncedValue, useListFilters } from "@/lib/use-list";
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

/** Course options, loaded when the dropdown opens and searched on the server. */
export function useCourseOptions() {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const settled = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const { data, isFetching } = useQuery({
    queryKey: [QUERY_KEYS.courseOptions, settled],
    queryFn: () =>
      apiGetList<CourseOption>(`${COURSES_API.list}?${new URLSearchParams({ q: settled })}`),
    enabled: isOpen,
    placeholderData: keepPreviousData,
  });
  const onOpenChange = (next: boolean) => {
    setIsOpen(next);
    if (!next) setSearch("");
  };
  return {
    isOpen,
    onOpenChange,
    search,
    setSearch,
    courses: data?.ok ? data.data : [],
    total: data?.ok ? data.meta.total : 0,
    error: data && !data.ok ? data.message : undefined,
    isLoading: isFetching || settled !== search.trim(),
  };
}
