import type { ReactNode } from "react";

/** Top bar of the admin panel; its controls are passed in. */
export function Topbar({ leading, children }: { leading?: ReactNode; children: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-line-soft bg-white px-4 sm:px-8">
      <div>{leading}</div>
      {children}
    </header>
  );
}
