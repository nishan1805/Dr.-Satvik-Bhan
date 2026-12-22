import type { ButtonHTMLAttributes, ReactNode } from "react";

/** Props for the shared button. */
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: "primary" | "secondary";
};

/** Shared button with the two variants used by public and admin pages. */
export function Button({ children, variant = "primary", className = "", ...props }: ButtonProps) {
  const base =
    "inline-flex min-h-11 items-center justify-center rounded-md px-4 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";
  const tone = variant === "primary" ? "bg-brand-500 text-white" : "bg-brand-50 text-brand-700";
  return (
    <button className={`${base} ${tone} ${className}`} {...props}>
      {children}
    </button>
  );
}
