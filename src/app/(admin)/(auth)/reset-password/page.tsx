import type { Metadata } from "next";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { AUTH_MESSAGES } from "@/messages";

/** Metadata for the reset page; no-referrer keeps the mailed token from leaking onward. */
export function generateMetadata(): Metadata {
  return { title: AUTH_MESSAGES.resetTitle, referrer: "no-referrer" };
}

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token_hash: tokenHash } = await searchParams;
  return <ResetPasswordForm tokenHash={typeof tokenHash === "string" ? tokenHash : undefined} />;
}
