import type { ReactNode } from "react";

/** Top bar of the admin panel; its controls are passed in. */
export function Topbar({ children }: { children: ReactNode }) {
  return (
    <header className="flex h-16 items-center justify-end gap-4 border-b border-line-soft bg-white px-4 sm:px-8">
      {children}
    </header>
  );
}
