import type { ReactNode } from "react";

/** Heading of an admin page, with its main action on the right. */
export function PageHeader({
  title,
  intro,
  action,
}: {
  title: string;
  intro?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-ink">{title}</h1>
        {intro && <p className="text-sm text-muted">{intro}</p>}
      </div>
      {action}
    </header>
  );
}
