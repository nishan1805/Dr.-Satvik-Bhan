"use client";

import { useId } from "react";

/** A few choices side by side, one picked. Radios underneath, so arrow keys work. */
export function SegmentedControl({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 text-xs font-medium text-text">{label}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg border border-line-soft bg-panel p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className={`flex min-h-11 cursor-pointer items-center justify-center rounded-md px-2 text-center text-xs font-semibold focus-within:outline focus-within:outline-2 focus-within:outline-brand-500 sm:min-h-9 ${option.value === value ? "bg-brand-500 text-white" : "text-muted hover:bg-hover"}`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
