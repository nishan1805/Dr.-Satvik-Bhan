import type { ReactNode } from "react";

/** A white block of a form with its heading. */
export function Card({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line-soft bg-white p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          {hint && <p className="text-xs text-subtle">{hint}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
