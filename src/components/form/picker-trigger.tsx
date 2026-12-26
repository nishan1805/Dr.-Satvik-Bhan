"use client";

import type { ButtonHTMLAttributes, Ref } from "react";
import { Icon } from "../icon";
import { FormField } from "./form-field";

/** `filter` is written as "Label: value"; `field` has its label above, for forms. */
export type PickerVariant = "filter" | "field";

export type PickerTriggerProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "id"> & {
  id: string;
  label: string;
  valueLabel: string;
  variant: PickerVariant;
  isOpen: boolean;
  icon?: string;
  error?: string;
  required?: boolean;
  ref: Ref<HTMLButtonElement>;
};

const border = (isOpen: boolean, error?: string) => {
  if (error) return "border-2 border-danger";
  return isOpen ? "border-brand-500 ring-1 ring-brand-500" : "border-line-soft hover:border-field";
};

/** The closed state shared by every dropdown and picker. */
export function PickerTrigger(props: PickerTriggerProps) {
  const { id, label, valueLabel, variant, isOpen, icon, error, required, ...button } = props;
  const isFilter = variant === "filter";
  const control = (
    <button
      id={id}
      type="button"
      aria-label={`${label}: ${valueLabel}`}
      aria-expanded={isOpen}
      aria-describedby={error ? `${id}-message` : undefined}
      className={`flex h-11 items-center justify-between gap-2.5 rounded-lg border bg-white px-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-60 sm:h-[42px] ${isFilter ? "" : "w-full"} ${border(isOpen, error)}`}
      {...button}
    >
      <span className="flex min-w-0 items-center gap-1.5">
        {isFilter && <span className="text-xs text-subtle">{label}:</span>}
        <span
          className={`truncate font-medium text-text ${isFilter ? "max-w-[180px] text-[13px]" : "text-base sm:text-sm"}`}
        >
          {valueLabel}
        </span>
      </span>
      <Icon
        name={icon ?? "chevron-down"}
        className={`text-subtle transition-transform ${icon ? "size-4" : "size-3"} ${isOpen && !icon ? "rotate-180" : ""}`}
      />
    </button>
  );
  if (isFilter) return control;
  return (
    <FormField id={id} label={label} required={required} error={error} compact>
      {control}
    </FormField>
  );
}
