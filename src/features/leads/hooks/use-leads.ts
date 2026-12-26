"use client";

import { useMutation, useQueryClient, useQuery, keepPreviousData } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useToast } from "@/components";
import { QUERY_KEYS, SESSION_EXPIRED_REASON, SEARCH_DEBOUNCE_MS } from "@/constants";
import { ERROR_CODES } from "@/constants/enum";
import { LOGIN_PATH, LEADS_API, COURSES_API } from "@/constants/paths";
import { apiGet, apiGetList } from "@/lib/api-client";
import type { LeadListQuery, LeadDetail, CourseOption } from "@/constants/schema";
import type { ApiResponse } from "@/types";
import { leadsHref } from "../leads-url";

/** The value once it has stopped changing for `delayMs`. */
function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
}

/** Changes the filters in the URL; the server then renders the matching page. */
export function useLeadsFilters(query: LeadListQuery) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const setFilters = (patch: Partial<LeadListQuery>) =>
    startTransition(() => router.push(leadsHref(query, patch), { scroll: false }));
  return { setFilters, isPending };
}

/**
 * Sends a change to the API, shows its message and refreshes what it affected.
 * `run` resolves with the response, so a form can show field errors.
 * A form or dialog passes `inForm` and shows `errorMessage` itself instead of a toast.
 */
export function useLeadAction({ inForm = false } = {}) {
  const router = useRouter();
  const toast = useToast();
  const queries = useQueryClient();
  const mutation = useMutation({
    mutationFn: (request: () => Promise<ApiResponse<unknown>>) => request(),
    onSuccess: async (result) => {
      if (!result.ok && result.error.code === ERROR_CODES.unauthorized) {
        window.location.replace(`${LOGIN_PATH}?reason=${SESSION_EXPIRED_REASON}`);
        return;
      }
      if (result.ok || !inForm) toast(result.message, result.ok ? "success" : "error");
      if (!result.ok) return;
      router.refresh();
      await Promise.all(
        [QUERY_KEYS.lead, QUERY_KEYS.courseOptions].map((key) =>
          queries.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
  const { data } = mutation;
  return {
    run: mutation.mutateAsync,
    isPending: mutation.isPending,
    errorMessage: data && !data.ok ? data.message : undefined,
  };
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
      apiGetList<CourseOption>(`${COURSES_API}?${new URLSearchParams({ q: settled })}`),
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
