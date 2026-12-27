"use client";

import { Icon } from "../icon";

export type FilterChip = { key: string; label: string; removeLabel: string; onRemove: () => void };

/** The filters in use, each removable, and one button that clears them all. */
export function FilterChips({
  chips,
  clearLabel,
  onClear,
}: {
  chips: FilterChip[];
  clearLabel: string;
  onClear: () => void;
}) {
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-line-soft px-4 py-2 sm:px-5">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          aria-label={chip.removeLabel}
          onClick={chip.onRemove}
          className="flex min-h-11 items-center gap-1.5 rounded-full bg-brand-50 px-3 text-xs font-medium text-brand-500 sm:min-h-8"
        >
          {chip.label}
          <Icon name="close" className="size-3" />
        </button>
      ))}
      <button
        type="button"
        onClick={onClear}
        className="ml-auto min-h-11 px-2 text-xs font-semibold text-brand-500 sm:min-h-8"
      >
        {clearLabel}
      </button>
    </div>
  );
}
