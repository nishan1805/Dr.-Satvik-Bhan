import type { ReactNode } from "react";

/** Centres the signed-out screens. */
export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <main className="flex min-h-dvh items-center justify-center px-4 py-8">{children}</main>;
}
