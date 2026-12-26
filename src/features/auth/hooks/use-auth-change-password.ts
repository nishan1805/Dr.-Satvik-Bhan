"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { SESSION_EXPIRED_REASON } from "@/constants";
import { LOGIN_PATH, AUTH_API } from "@/constants/paths";
import { ERROR_CODES } from "@/constants/enum";
import { apiPost } from "@/lib/api-client";
import { applyFieldErrors } from "@/lib/utils";
import { changePasswordSchema, type ChangePasswordInput } from "@/constants/schema";
import { toAlert } from "../to-alert";

// A full load, so nothing from the ended session stays in memory.
const goToLogin = () => window.location.replace(LOGIN_PATH);

/** Change-password form state. A wrong current password is shown only on its own field. */
export function useAuthChangePassword() {
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  });
  const mutation = useMutation({
    mutationFn: (input: ChangePasswordInput) => apiPost(AUTH_API.changePassword, input),
    onSuccess: (result) => {
      if (result.ok) return;
      applyFieldErrors(form.setError, result.error.fields);
      if (result.error.code === ERROR_CODES.unauthorized) {
        window.location.replace(`${LOGIN_PATH}?reason=${SESSION_EXPIRED_REASON}`);
      }
    },
  });
  const result = mutation.data;
  const failure = result?.ok === false ? result : undefined;
  const isFieldOnly = failure?.error.code === ERROR_CODES.wrongPassword;
  return {
    form,
    submit: form.handleSubmit((input) => mutation.mutate(input)),
    alert: failure && !isFieldOnly ? toAlert(failure) : null,
    // Set once the password is changed; the session has ended by then.
    doneMessage: result?.ok ? result.message : undefined,
    goToLogin,
    isSubmitting: mutation.isPending,
  };
}
