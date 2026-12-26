import { Icon } from "../icon";

const TONES = {
  info: "bg-info-soft text-info",
  neutral: "bg-neutral-soft text-subtle",
  warning: "bg-brand-soft text-follow",
  danger: "bg-danger-soft text-danger",
  success: "bg-success-soft text-success",
  caution: "bg-warning-soft text-warning-strong",
} as const;

export type BadgeTone = keyof typeof TONES;

/** Small coloured pill with an icon, for a row's status. */
export function StatusBadge({
  tone,
  icon,
  label,
}: {
  tone: BadgeTone;
  icon?: string;
  label: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full py-0.5 ${icon ? "pl-1.5" : "pl-2.5"} pr-2.5 text-xs font-medium ${TONES[tone]}`}
    >
      {icon && <Icon name={icon} />}
      {label}
    </span>
  );
}
