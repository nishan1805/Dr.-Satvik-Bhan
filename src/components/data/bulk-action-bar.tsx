import type { ReactNode } from "react";

/** Look of an action inside the bar. */
export const BULK_ACTION_CLASS =
  "flex min-h-11 items-center gap-1.5 rounded-md bg-white/10 px-2.5 text-xs font-medium text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:min-h-8";

/** Floating bar shown while rows are ticked. */
export function BulkActionBar({
  countLabel,
  clearLabel,
  onClear,
  children,
}: {
  countLabel: string;
  clearLabel: string;
  onClear: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-x-4 bottom-4 z-10 flex flex-wrap items-center justify-center gap-3 rounded-xl bg-inverse px-4 py-2.5 shadow-modal sm:left-auto sm:right-6">
      <span
        aria-live="polite"
        className="rounded-md bg-brand-500 px-2 py-1 text-xs font-semibold text-white"
      >
        {countLabel}
      </span>
      {children}
      <button
        type="button"
        onClick={onClear}
        className="min-h-11 px-1.5 text-xs text-white/70 sm:min-h-8"
      >
        {clearLabel}
      </button>
    </div>
  );
}
