import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/components/login-form";
import { toSafePath } from "@/lib/safe-path";
import { AUTH_MESSAGES } from "@/messages";

/** Generates metadata for the sign-in page. */
export function generateMetadata(): Metadata {
  return { title: AUTH_MESSAGES.signIn };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, reason } = await searchParams;
  return (
    <LoginForm
      nextPath={toSafePath(next)}
      reason={typeof reason === "string" ? reason : undefined}
    />
  );
}
