"use client";

import { GENERIC_MESSAGES } from "@/messages";

/** Client error boundary shared by every route in the app. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <p>{GENERIC_MESSAGES.internalError}</p>
      <button type="button" className="mt-3 underline" onClick={reset}>
        {GENERIC_MESSAGES.tryAgain}
      </button>
    </main>
  );
}
