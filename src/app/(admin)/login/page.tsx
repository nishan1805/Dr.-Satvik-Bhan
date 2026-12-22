import type { Metadata } from "next";
import { LOGIN_MESSAGES } from "@/messages";

/** Generates metadata for the sign-in page. */
export function generateMetadata(): Metadata {
  return { title: LOGIN_MESSAGES.title };
}

export default function LoginPage() {
  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="text-2xl font-semibold">{LOGIN_MESSAGES.title}</h1>
      <p className="mt-2">{LOGIN_MESSAGES.intro}</p>
    </main>
  );
}
