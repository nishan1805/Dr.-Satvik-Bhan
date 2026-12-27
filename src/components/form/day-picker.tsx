"use client";

import { Icon } from "../icon";

/** Chips for the days of the week; any number can be ticked. */
export function DayPicker({
  label,
  options,
  values,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  values: string[];
  onChange: (values: string[]) => void;
}) {
  const picked = new Set(values);
  // Kept in the order of the options, whatever order they were ticked in.
  const toggle = (value: string) =>
    onChange(
      options
        .filter((option) => picked.has(option.value) !== (option.value === value))
        .map((option) => option.value),
    );
  return (
    <fieldset>
      <legend className="mb-1.5 text-xs font-medium text-text">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const isOn = picked.has(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isOn}
              onClick={() => toggle(option.value)}
              className={`flex min-h-11 min-w-12 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium sm:min-h-9 ${isOn ? "border-brand-500 bg-brand-50 text-brand-500" : "border-line-soft text-text hover:bg-hover"}`}
            >
              {isOn && <Icon name="check" className="size-3" />}
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
