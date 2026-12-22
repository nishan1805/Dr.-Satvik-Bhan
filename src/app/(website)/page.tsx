import type { Metadata } from "next";
import { SITE_MESSAGES } from "@/messages";

// Next.js reads this at build time and requires a literal.
export const revalidate = 3600;

/** Generates home-page metadata from shared site copy. */
export function generateMetadata(): Metadata {
  return {
    title: SITE_MESSAGES.homeTitle,
    description: SITE_MESSAGES.description,
    openGraph: {
      title: SITE_MESSAGES.homeTitle,
      description: SITE_MESSAGES.description,
    },
  };
}

export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-3xl font-semibold">{SITE_MESSAGES.homeTitle}</h1>
      <p className="mt-3">{SITE_MESSAGES.homeBody}</p>
    </main>
  );
}
