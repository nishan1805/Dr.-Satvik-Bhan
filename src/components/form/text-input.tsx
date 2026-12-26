"use client";

import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { FormField } from "./form-field";

/** Props for the shared text input. `ref` lets React Hook Form register it. */
export type TextInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  error?: string;
  hint?: string;
  trailing?: ReactNode;
  /** The panel's smaller field; auth screens use the large one. */
  compact?: boolean;
  ref?: Ref<HTMLInputElement>;
};

/** Labelled input with error state and an optional control at its right edge. */
export function TextInput(props: TextInputProps) {
  const { label, error, hint, trailing, required, compact, ...input } = props;
  const id = useId();
  const idle = `border ${compact ? "border-line-soft" : "border-field"}`;
  const border = error
    ? "border-2 border-danger"
    : `${idle} focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500`;
  // 16px text on small screens stops iOS from zooming into the field.
  const box = compact ? "h-11 pl-3 sm:h-[42px]" : "h-12 pl-4";
  const text = compact ? "text-base sm:text-sm" : "text-base";
  return (
    <FormField
      id={id}
      label={label}
      required={required}
      error={error}
      hint={hint}
      compact={compact}
    >
      <div className={`flex items-center rounded-lg bg-white pr-1 ${box} ${border}`}>
        <input
          id={id}
          className={`h-full min-w-0 flex-1 bg-transparent pr-3 text-text outline-none ${text}`}
          aria-required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? `${id}-message` : undefined}
          {...input}
        />
        {trailing}
      </div>
    </FormField>
  );
}
