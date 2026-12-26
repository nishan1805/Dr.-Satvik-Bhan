import Image from "next/image";
import type { ReactNode } from "react";

/** Props shared by every labelled form control. */
export type FormFieldProps = {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  /** Smaller label and hint, used inside the admin panel. */
  compact?: boolean;
  children: ReactNode;
};

/** Label, control, then either the error (with icon) or a hint. */
export function FormField({ id, label, required, error, hint, compact, children }: FormFieldProps) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <label htmlFor={id} className={`font-medium text-text ${compact ? "text-xs" : "text-sm"}`}>
        {label}
        {required && (
          <span className="ml-1 text-danger" aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`${id}-message`} className="flex items-center gap-1.5 text-xs text-danger">
          <Image src="/assets/icons/error-circle.svg" alt="" width={14} height={14} />
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-message`} className={`text-subtle ${compact ? "text-[11px]" : "text-xs"}`}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}
