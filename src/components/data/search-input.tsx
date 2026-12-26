"use client";

import { useEffect, useRef, useState } from "react";
import { SEARCH_DEBOUNCE_MS, SEARCH_MAX_LENGTH } from "@/constants";
import { Icon } from "../icon";

/** Search box that reports once typing pauses. Clearing `value` from outside empties it. */
export function SearchInput({
  value,
  placeholder,
  onSearch,
}: {
  value: string;
  placeholder: string;
  onSearch: (text: string) => void;
}) {
  const [text, setText] = useState(value);
  const [sent, setSent] = useState(value);
  const [seen, setSeen] = useState(value);
  // Only an outside clear resets the box; our own searches coming back must not undo typing.
  if (value !== seen) {
    setSeen(value);
    if (!value && sent) {
      setText("");
      setSent("");
    }
  }
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <label className="flex h-11 w-full items-center gap-2 rounded-lg border border-line bg-white px-3 focus-within:border-brand-500 sm:h-[42px] sm:max-w-[280px]">
      <Icon name="search" className="size-5 text-muted" />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={text}
        maxLength={SEARCH_MAX_LENGTH}
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            setSent(next.trim());
            onSearch(next.trim());
          }, SEARCH_DEBOUNCE_MS);
        }}
        className="h-full min-w-0 flex-1 bg-transparent text-base text-text outline-none sm:text-sm"
      />
    </label>
  );
}
