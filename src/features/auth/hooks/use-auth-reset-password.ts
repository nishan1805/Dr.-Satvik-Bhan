"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { AUTH_API } from "@/constants/paths";
import { ERROR_CODES } from "@/constants/enum";
import { apiPost } from "@/lib/api-client";
import { applyFieldErrors } from "@/lib/utils";
import { resetFormSchema, type ResetFormInput } from "@/constants/schema";
import { toAlert } from "../to-alert";

/** New-password form state and which of the three screens to show. */
export function useAuthResetPassword(tokenHash: string | undefined) {
  const form = useForm<ResetFormInput>({
    resolver: zodResolver(resetFormSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const mutation = useMutation({
    mutationFn: (input: ResetFormInput) => apiPost(AUTH_API.resetPassword, { ...input, tokenHash }),
    onSuccess: (result) => {
      if (!result.ok) applyFieldErrors(form.setError, result.error.fields);
    },
  });
  const result = mutation.data;
  const failure = result?.ok === false ? result : undefined;
  const isExpired = !tokenHash || failure?.error.code === ERROR_CODES.linkExpired;
  return {
    form,
    submit: form.handleSubmit((input) => mutation.mutate(input)),
    alert: failure ? toAlert(failure) : null,
    doneMessage: result?.ok ? result.message : undefined,
    screen: isExpired ? "expired" : "form",
    isSubmitting: mutation.isPending,
  } as const;
}
