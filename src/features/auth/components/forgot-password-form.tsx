"use client";

import Link from "next/link";
import { Alert, Button, buttonClasses, TextInput } from "@/components";
import { LOGIN_PATH } from "@/constants/paths";
import { AUTH_MESSAGES } from "@/messages";
import { useAuthForgotPassword } from "../hooks/use-auth-forgot-password";
import { AuthCard, BackToSignIn } from "./auth-card";

function SentCard({
  message,
  state,
}: {
  message: string;
  state: ReturnType<typeof useAuthForgotPassword>;
}) {
  return (
    <AuthCard title={AUTH_MESSAGES.sentTitle} intro={message}>
      {state.alert && <Alert {...state.alert} />}
      <Link href={LOGIN_PATH} className={`${buttonClasses()} w-full`}>
        {AUTH_MESSAGES.sentBack}
      </Link>
      <button
        type="button"
        onClick={state.resend}
        disabled={state.isSending}
        className="min-h-11 text-xs font-medium text-brand-500 disabled:text-muted"
      >
        {state.isSending ? AUTH_MESSAGES.sending : AUTH_MESSAGES.resend}
      </button>
      <p role="status" className="text-xs text-muted empty:hidden">
        {state.isResent ? AUTH_MESSAGES.resent : ""}
      </p>
    </AuthCard>
  );
}

/** Asks for a reset mail, then shows "Check your email". */
export function ForgotPasswordForm() {
  const state = useAuthForgotPassword();
  const { register, formState } = state.form;
  if (state.sentMessage) return <SentCard message={state.sentMessage} state={state} />;
  return (
    <AuthCard title={AUTH_MESSAGES.forgotTitle} intro={AUTH_MESSAGES.forgotIntro}>
      {state.alert && <Alert {...state.alert} />}
      <form
        method="post"
        noValidate
        onSubmit={state.submit}
        className="flex w-full flex-col gap-[18px]"
      >
        <TextInput
          label={AUTH_MESSAGES.email}
          type="email"
          autoComplete="username"
          placeholder={AUTH_MESSAGES.emailPlaceholder}
          required
          error={formState.errors.email?.message}
          {...register("email")}
        />
        <Button type="submit" disabled={state.isSending}>
          {state.isSending ? AUTH_MESSAGES.sending : AUTH_MESSAGES.sendLink}
        </Button>
      </form>
      <BackToSignIn />
    </AuthCard>
  );
}
