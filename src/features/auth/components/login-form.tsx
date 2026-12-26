"use client";

import Link from "next/link";
import { Alert, Button, PasswordInput, TextInput } from "@/components";
import { FORGOT_PASSWORD_PATH } from "@/constants/paths";
import { AUTH_MESSAGES } from "@/messages";
import { useAuthLogin } from "../hooks/use-auth-login";
import { AuthCard } from "./auth-card";

type LoginState = ReturnType<typeof useAuthLogin>;

function submitLabel({ isSubmitting, isLocked, isOffline }: LoginState): string {
  if (isSubmitting) return AUTH_MESSAGES.signingIn;
  if (isLocked) return AUTH_MESSAGES.tryLater;
  return isOffline ? AUTH_MESSAGES.tryAgain : AUTH_MESSAGES.signIn;
}

/** Sign-in card with every state from the design. */
export function LoginForm(props: { nextPath: string; reason?: string }) {
  const state = useAuthLogin(props);
  const { register, formState } = state.form;
  return (
    <AuthCard title={AUTH_MESSAGES.signInTitle} intro={AUTH_MESSAGES.signInIntro}>
      {state.alert && <Alert {...state.alert} />}
      {/* method="post" keeps the password out of the URL if JavaScript has not loaded yet. */}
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
        <PasswordInput
          label={AUTH_MESSAGES.password}
          autoComplete="current-password"
          placeholder={AUTH_MESSAGES.passwordPlaceholder}
          required
          error={formState.errors.password?.message}
          {...register("password")}
        />
        <Link
          href={FORGOT_PASSWORD_PATH}
          className="flex min-h-9 items-center self-end text-xs font-medium text-brand-500"
        >
          {AUTH_MESSAGES.forgotLink}
        </Link>
        <Button type="submit" disabled={state.isSubmitting || state.isLocked}>
          {submitLabel(state)}
        </Button>
      </form>
    </AuthCard>
  );
}
