import type { Metadata } from "next";
import type { ReactNode } from "react";
import { QueryProvider } from "@/components";
import { ADMIN_MESSAGES } from "@/messages";

/** Admin shell. Search engines must never index these routes. */
export const metadata: Metadata = {
  title: { default: ADMIN_MESSAGES.name, template: `%s | ${ADMIN_MESSAGES.name}` },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="min-h-dvh bg-canvas">
      <QueryProvider>{children}</QueryProvider>
    </div>
  );
}
