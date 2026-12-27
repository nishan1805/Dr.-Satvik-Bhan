"use client";

// Hooks shared by every module's list screen.
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useToast } from "@/components";
import { QUERY_KEYS, SESSION_EXPIRED_REASON } from "@/constants";
import { ERROR_CODES } from "@/constants/enum";
import { LOGIN_PATH } from "@/constants/paths";
import type { ApiResponse } from "@/types";

/** The value once it has stopped changing for `delayMs`. */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
}

/** Changes the filters in the URL; the server then renders the matching page. */
export function useListFilters<Patch>(toHref: (patch: Patch) => string) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const setFilters = (patch: Patch) =>
    startTransition(() => router.push(toHref(patch), { scroll: false }));
  return { setFilters, isPending };
}

/**
 * Sends a change to the API, shows its message and refreshes what it affected.
 * `run` resolves with the response, so a form can show field errors.
 * A form or dialog passes `inForm` and shows `errorMessage` itself instead of a toast.
 * A request that only needs confirming is left to the caller.
 */
export function useApiAction({ inForm = false, queryKeys = [] as readonly string[] } = {}) {
  const router = useRouter();
  const toast = useToast();
  const queries = useQueryClient();
  const mutation = useMutation({
    mutationFn: (request: () => Promise<ApiResponse<unknown>>) => request(),
    onSuccess: async (result) => {
      const code = result.ok ? null : result.error.code;
      if (code === ERROR_CODES.unauthorized) {
        window.location.replace(`${LOGIN_PATH}?reason=${SESSION_EXPIRED_REASON}`);
        return;
      }
      if (code === ERROR_CODES.conflict) return;
      if (result.ok || !inForm) toast(result.message, result.ok ? "success" : "error");
      if (!result.ok) return;
      router.refresh();
      // Any change may add to or clear "Needs attention".
      const stale = [QUERY_KEYS.attention, ...queryKeys];
      await Promise.all(stale.map((key) => queries.invalidateQueries({ queryKey: [key] })));
    },
  });
  const { data } = mutation;
  const isFailure = data && !data.ok && data.error.code !== ERROR_CODES.conflict;
  return {
    run: mutation.mutateAsync,
    isPending: mutation.isPending,
    errorMessage: isFailure ? data.message : undefined,
  };
}
