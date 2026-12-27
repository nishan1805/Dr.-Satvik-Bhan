"use client";

import { formatTime } from "@/lib/date";
import { Select } from "./select";

const STEP_MINUTES = 15;

const pad = (value: number) => String(value).padStart(2, "0");
const toOption = (value: string) => ({ value, label: formatTime(value) });

const TIMES = Array.from({ length: (24 * 60) / STEP_MINUTES }, (_, index) => {
  const minutes = index * STEP_MINUTES;
  return toOption(`${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`);
});

/** Picks a time of day. Exchanges "HH:mm"; `emptyLabel` allows choosing none (""). */
export function TimePicker({
  value,
  emptyLabel,
  ...props
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  emptyLabel?: string;
  error?: string;
  required?: boolean;
}) {
  // A saved time between two steps stays selectable.
  const isListed = !value || TIMES.some((time) => time.value === value);
  const times = isListed
    ? TIMES
    : [...TIMES, toOption(value)].sort((a, b) => a.value.localeCompare(b.value));
  const options = emptyLabel ? [{ value: "", label: emptyLabel }, ...times] : times;
  return <Select {...props} value={value} options={options} icon="clock" />;
}
