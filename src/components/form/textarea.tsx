"use client";

import { useId, type Ref, type TextareaHTMLAttributes } from "react";
import { FormField } from "./form-field";

/** Labelled multi-line input with a character counter. */
export function Textarea({
  label,
  error,
  maxLength,
  length,
  ref,
  ...textarea
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & {
  label: string;
  error?: string;
  /** Characters typed so far, for the counter. */
  length: number;
  maxLength: number;
  ref?: Ref<HTMLTextAreaElement>;
}) {
  const id = useId();
  const hint = `${length}/${maxLength}`;
  return (
    <FormField id={id} label={label} error={error} hint={hint} compact>
      <textarea
        id={id}
        ref={ref}
        maxLength={maxLength}
        rows={3}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-message`}
        className="w-full rounded-lg border border-line-soft bg-white p-3 text-base text-text outline-none focus:border-brand-500 sm:text-[13px]"
        {...textarea}
      />
    </FormField>
  );
}
