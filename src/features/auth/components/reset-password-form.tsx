"use client";

import Link from "next/link";
import { Alert, Button, buttonClasses, PasswordInput } from "@/components";
import { FORGOT_PASSWORD_PATH, LOGIN_PATH } from "@/constants/paths";
import { AUTH_MESSAGES } from "@/messages";
import { useAuthResetPassword } from "../hooks/use-auth-reset-password";
import { AuthCard, BackToSignIn } from "./auth-card";

function ExpiredCard() {
  return (
    <AuthCard title={AUTH_MESSAGES.expiredTitle} intro={AUTH_MESSAGES.expiredBody}>
      <Link href={FORGOT_PASSWORD_PATH} className={`${buttonClasses()} w-full`}>
        {AUTH_MESSAGES.requestNew}
      </Link>
      <BackToSignIn />
    </AuthCard>
  );
}

function UpdatedCard({ message }: { message: string }) {
  return (
    <AuthCard title={AUTH_MESSAGES.updatedTitle} intro={message}>
      <Link href={LOGIN_PATH} className={`${buttonClasses()} w-full`}>
        {AUTH_MESSAGES.sentBack}
      </Link>
    </AuthCard>
  );
}

/** New password screen, plus its "expired link" and "updated" results. */
export function ResetPasswordForm({ tokenHash }: { tokenHash?: string }) {
  const state = useAuthResetPassword(tokenHash);
  const { register, formState } = state.form;
  const { errors } = formState;
  if (state.screen === "expired") return <ExpiredCard />;
  if (state.doneMessage) return <UpdatedCard message={state.doneMessage} />;
  const hasError = Boolean(errors.password || errors.confirmPassword);
  const intro = hasError ? AUTH_MESSAGES.resetFix : AUTH_MESSAGES.resetIntro;
  return (
    <AuthCard title={AUTH_MESSAGES.resetTitle} intro={intro}>
      {state.alert && <Alert {...state.alert} />}
      <form
        method="post"
        noValidate
        onSubmit={state.submit}
        className="flex w-full flex-col gap-[18px]"
      >
        <PasswordInput
          label={AUTH_MESSAGES.newPassword}
          autoComplete="new-password"
          placeholder={AUTH_MESSAGES.newPasswordPlaceholder}
          required
          error={errors.password?.message}
          {...register("password", { deps: ["confirmPassword"] })}
        />
        <PasswordInput
          label={AUTH_MESSAGES.confirmPassword}
          autoComplete="new-password"
          placeholder={AUTH_MESSAGES.confirmPlaceholder}
          required
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        {!hasError && <p className="text-center text-xs text-muted">{AUTH_MESSAGES.resetHint}</p>}
        <Button type="submit" disabled={state.isSubmitting || hasError}>
          {state.isSubmitting ? AUTH_MESSAGES.updating : AUTH_MESSAGES.updatePassword}
        </Button>
      </form>
      <BackToSignIn />
    </AuthCard>
  );
}
