"use client";

import { useEffect, useState, type HTMLAttributes, type KeyboardEvent } from "react";
import { Icon } from "../icon";

/** One choice of a dropdown. */
export type SelectOption = {
  value: string;
  label: string;
  meta?: string;
  /** Colour class of a small dot before the label. */
  dot?: string;
};

/**
 * Arrow keys move and Enter picks. A search box keeps Home, End and Space for typing.
 */
export function useListNavigation(
  count: number,
  onPick: (index: number) => void,
  { start = 0, isSearch = false } = {},
) {
  const [active, setActive] = useState(Math.max(start, 0));
  const index = Math.min(active, Math.max(count - 1, 0));
  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, number> = { ArrowDown: index + 1, ArrowUp: index - 1 };
    if (!isSearch) Object.assign(moves, { Home: 0, End: count - 1 });
    if (event.key in moves) setActive((moves[event.key] + count) % (count || 1));
    else if (event.key === "Enter" || (!isSearch && event.key === " ")) {
      if (count) onPick(index);
    } else return;
    event.preventDefault();
  };
  return { active: index, setActive, onKeyDown };
}

/** The options of a dropdown, with the chosen one highlighted. */
export function OptionList({
  id,
  options,
  selected,
  active,
  onActive,
  onPick,
  ...list
}: Omit<HTMLAttributes<HTMLUListElement>, "id"> & {
  id: string;
  options: SelectOption[];
  /** One value, or several when more than one can be picked. */
  selected: string | string[];
  active: number;
  onActive: (index: number) => void;
  onPick: (index: number) => void;
}) {
  useEffect(() => {
    document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [id, active]);
  const chosen = new Set([selected].flat());
  return (
    <ul
      id={id}
      role="listbox"
      aria-multiselectable={Array.isArray(selected)}
      className="max-h-64 overflow-y-auto outline-none"
      {...list}
    >
      {options.map((option, index) => (
        <li
          key={option.value}
          id={`${id}-${index}`}
          role="option"
          aria-selected={chosen.has(option.value)}
          onClick={() => onPick(index)}
          onPointerMove={() => onActive(index)}
          className={`flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-lg px-2.5 text-[13px] sm:min-h-9 ${chosen.has(option.value) ? "bg-brand-50 font-semibold text-brand-500" : index === active ? "bg-hover text-text" : "text-text"}`}
        >
          <span className="flex min-w-0 items-center gap-2">
            {option.dot && <span className={`size-2 shrink-0 rounded-full ${option.dot}`} />}
            <span className="truncate">{option.label}</span>
          </span>
          {chosen.has(option.value) ? (
            <Icon name="check" className="size-3.5" />
          ) : (
            option.meta && <span className="text-[11px] text-subtle">{option.meta}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
