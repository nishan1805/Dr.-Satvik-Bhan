"use client";

import type { ReactNode } from "react";
import { Icon } from "../icon";
import { MENU_ITEM_CLASS } from "./dropdown-menu";

/** The highlighted "Change status" block of a menu. `current` is marked when one row is meant. */
export function StatusMenuItems<Status extends string>({
  label,
  statuses,
  current,
  badge,
  onPick,
}: {
  label: string;
  statuses: readonly Status[];
  current?: Status;
  badge: (status: Status) => ReactNode;
  onPick: (status: Status) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="my-1 flex flex-col gap-0.5 rounded-lg border border-brand-500/25 bg-brand-50 p-1"
    >
      <p className="px-2 pb-0.5 pt-1 text-[11px] font-semibold uppercase tracking-wide text-brand-700">
        {label}
      </p>
      {statuses.map((status) => (
        <button
          key={status}
          type="button"
          role={current ? "menuitemradio" : "menuitem"}
          aria-checked={current ? status === current : undefined}
          className={`${MENU_ITEM_CLASS} justify-between focus-visible:ring-1 focus-visible:ring-brand-500 ${status === current ? "bg-white shadow-sm" : ""}`}
          onClick={() => onPick(status)}
        >
          {badge(status)}
          {status === current && <Icon name="check" className="size-3.5 text-brand-500" />}
        </button>
      ))}
    </div>
  );
}
