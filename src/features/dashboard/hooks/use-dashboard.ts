"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { QUERY_KEYS } from "@/constants";
import { ATTENTION_API } from "@/constants/paths";
import { apiGet } from "@/lib/api-client";
import type { AttentionItem } from "@/modules/dashboard/dashboard.service";

const MINUTE_MS = 60_000;

/** The "Needs attention" items of the bell; loaded after the page. */
export function useAttention() {
  const { data, isPending } = useQuery({
    queryKey: [QUERY_KEYS.attention],
    queryFn: () => apiGet<AttentionItem[]>(ATTENTION_API),
    staleTime: MINUTE_MS,
  });
  return {
    items: data?.ok ? data.data : [],
    errorMessage: data && !data.ok ? data.message : undefined,
    isLoading: isPending,
  };
}

/** Whole minutes since the page's numbers were read. */
function useMinutesSince(instant: number): number {
  const [now, setNow] = useState(instant);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), MINUTE_MS / 2);
    return () => clearInterval(timer);
  }, []);
  return Math.max(0, Math.floor((now - instant) / MINUTE_MS));
}

/** Reads the dashboard again, and says how old it is. */
export function useDashboardRefresh(loadedAt: number) {
  const router = useRouter();
  const [isRefreshing, startTransition] = useTransition();
  const minutes = useMinutesSince(loadedAt);
  return { minutes, isRefreshing, refresh: () => startTransition(() => router.refresh()) };
}
