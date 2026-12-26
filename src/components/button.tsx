import type { ButtonHTMLAttributes, ReactNode } from "react";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed";

const VARIANTS = {
  primary: "bg-brand-500 text-white disabled:bg-line disabled:text-muted",
  secondary: "border border-line-soft bg-white text-text disabled:text-subtle",
  danger: "bg-danger text-white disabled:bg-line disabled:text-muted",
} as const;

const SIZES = {
  large: "min-h-12 px-6 text-base font-semibold",
  medium: "min-h-11 px-4 text-sm font-medium sm:min-h-10 sm:text-[13px]",
} as const;

/** Props for the shared button. */
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
};

/** The button classes, for links that must look like a button. */
export function buttonClasses(
  variant: keyof typeof VARIANTS = "primary",
  size: keyof typeof SIZES = "large",
): string {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]}`;
}

/** Shared button. Defaults to `type="button"` so it never submits a form by accident. */
export function Button({ variant, size, className = "", type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={`${buttonClasses(variant, size)} ${className}`} {...props} />
  );
}
