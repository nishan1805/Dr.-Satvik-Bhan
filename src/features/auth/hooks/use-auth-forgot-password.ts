"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { AUTH_API } from "@/constants/paths";
import { apiPost } from "@/lib/api-client";
import { applyFieldErrors } from "@/lib/utils";
import { forgotPasswordSchema, type ForgotPasswordInput } from "@/constants/schema";
import { toAlert } from "../to-alert";

/** Forgot-password form state, including the "check your email" step and resend. */
export function useAuthForgotPassword() {
  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });
  const request = (input: ForgotPasswordInput) => apiPost(AUTH_API.forgotPassword, input);
  const first = useMutation({
    mutationFn: request,
    onSuccess: (result) => {
      if (!result.ok) applyFieldErrors(form.setError, result.error.fields);
    },
  });
  const again = useMutation({ mutationFn: request });
  const latest = again.data ?? first.data;
  return {
    form,
    submit: form.handleSubmit((input) => first.mutate(input)),
    resend: () => again.mutate(form.getValues()),
    alert: latest?.ok === false ? toAlert(latest) : null,
    sentMessage: first.data?.ok ? first.data.message : undefined,
    isSending: first.isPending || again.isPending,
    isResent: again.data?.ok === true,
  };
}
