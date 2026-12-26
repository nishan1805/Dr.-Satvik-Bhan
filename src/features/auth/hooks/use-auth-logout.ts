"use client";

import { useMutation } from "@tanstack/react-query";
import { LOGIN_PATH, AUTH_API } from "@/constants/paths";
import { ERROR_CODES } from "@/constants/enum";
import { apiPost } from "@/lib/api-client";
import type { ApiResponse } from "@/types";

// An expired session is already signed out.
const isSignedOut = (result: ApiResponse<unknown>) =>
  result.ok || result.error.code === ERROR_CODES.unauthorized;

/** Signs out, then loads the login page so no panel data stays in memory. */
export function useAuthLogout() {
  const mutation = useMutation({
    mutationFn: () => apiPost(AUTH_API.logout),
    onSuccess: (result) => {
      if (isSignedOut(result)) window.location.replace(LOGIN_PATH);
    },
  });
  const result = mutation.data;
  return {
    logOut: () => mutation.mutate(),
    // Stays pending while the login page loads.
    isPending: mutation.isPending || (result !== undefined && isSignedOut(result)),
    errorMessage: result && !isSignedOut(result) ? result.message : undefined,
  };
}
