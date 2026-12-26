"use client";

import { PAGE_SIZE_OPTIONS } from "@/constants";
import { UI_MESSAGES } from "@/messages";
import { Button } from "../button";
import { Select } from "../form/select";
import { Icon } from "../icon";

const SIZES = PAGE_SIZE_OPTIONS.map((size) => ({ value: String(size), label: String(size) }));

/** Page size, the range shown, and previous / next. */
export function Pagination({
  page,
  pageSize,
  total,
  noun,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  noun: string;
  onChange: (next: { page: number; pageSize: number }) => void;
}) {
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 p-5 text-sm text-muted">
      <Select
        variant="filter"
        label={UI_MESSAGES.showEntries}
        value={String(pageSize)}
        options={SIZES}
        onChange={(size) => onChange({ page: 1, pageSize: Number(size) })}
      />
      <p aria-live="polite">{UI_MESSAGES.showing(from, to, total, noun)}</p>
      {total > pageSize && (
        <div className="ml-auto flex gap-2">
          <Button
            variant="secondary"
            size="medium"
            aria-label={UI_MESSAGES.previousPage}
            disabled={page <= 1}
            onClick={() => onChange({ page: page - 1, pageSize })}
          >
            <Icon name="chevron-left" className="size-3.5" />
          </Button>
          <Button
            variant="secondary"
            size="medium"
            aria-label={UI_MESSAGES.nextPage}
            disabled={to >= total}
            onClick={() => onChange({ page: page + 1, pageSize })}
          >
            <Icon name="chevron-left" className="size-3.5 rotate-180" />
          </Button>
        </div>
      )}
    </div>
  );
}
