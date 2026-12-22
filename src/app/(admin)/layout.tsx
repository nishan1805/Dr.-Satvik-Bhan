import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ADMIN_MESSAGES } from "@/messages";

/** Admin shell. Search engines must never index these routes. */
export const metadata: Metadata = {
  title: { default: ADMIN_MESSAGES.name, template: `%s | ${ADMIN_MESSAGES.name}` },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="min-h-dvh">
      <header className="border-b p-4 font-semibold">{ADMIN_MESSAGES.name}</header>
      {children}
    </div>
  );
}
