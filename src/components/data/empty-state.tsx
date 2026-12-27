import type { ReactNode } from "react";
import { Icon } from "../icon";

/** Shown instead of a list that has nothing in it. */
export function EmptyState({
  message,
  title,
  icon,
  action,
}: {
  message: string;
  title?: string;
  icon?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      {icon && (
        <span className="flex size-11 items-center justify-center rounded-full bg-neutral-soft text-brand-500">
          <Icon name={icon} className="size-5" />
        </span>
      )}
      {title && <p className="text-sm font-semibold text-text">{title}</p>}
      <p className="max-w-xs text-sm text-muted">{message}</p>
      {action}
    </div>
  );
}
