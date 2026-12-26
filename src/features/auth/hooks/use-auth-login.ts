"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { SESSION_EXPIRED_REASON } from "@/constants";
import { AUTH_API } from "@/constants/paths";
import { ERROR_CODES } from "@/constants/enum";
import { apiPost } from "@/lib/api-client";
import { applyFieldErrors } from "@/lib/utils";
import { SESSION_EXPIRED_ALERT } from "@/messages";
import { loginSchema, type LoginInput, type SessionAdmin } from "@/constants/schema";
import { toAlert } from "../to-alert";

const EXPIRED_ALERT = { tone: "warning", ...SESSION_EXPIRED_ALERT } as const;

/** Sign-in form state: validation, submit, the alert to show and the button state. */
export function useAuthLogin({ nextPath, reason }: { nextPath: string; reason?: string }) {
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const mutation = useMutation({
    mutationFn: (input: LoginInput) => apiPost<SessionAdmin>(AUTH_API.login, input),
    onSuccess: (result) => {
      // A full load, so the server renders the panel with the new cookies.
      if (result.ok) return window.location.replace(nextPath);
      applyFieldErrors(form.setError, result.error.fields);
      if (result.error.code === ERROR_CODES.rateLimited) form.resetField("password");
    },
  });
  const email = useWatch({ control: form.control, name: "email" });
  const failure = mutation.data?.ok === false ? mutation.data : undefined;
  const code = failure?.error.code;
  const expired = reason === SESSION_EXPIRED_REASON && !mutation.data ? EXPIRED_ALERT : null;
  return {
    form,
    submit: form.handleSubmit((input) => mutation.mutate(input)),
    alert: failure ? toAlert(failure) : expired,
    isSubmitting: mutation.isPending || mutation.data?.ok === true,
    // The limit is per address, so a different email may try again.
    isLocked:
      code === ERROR_CODES.rateLimited && email.trim().toLowerCase() === mutation.variables?.email,
    isOffline: code === ERROR_CODES.network,
  };
}
