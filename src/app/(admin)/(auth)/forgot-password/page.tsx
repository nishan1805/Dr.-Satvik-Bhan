import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { AUTH_MESSAGES } from "@/messages";

/** Generates metadata for the forgot-password page. */
export function generateMetadata(): Metadata {
  return { title: AUTH_MESSAGES.forgotTitle };
}

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
