import type { ReactNode } from "react";
import { Icon } from "../icon";

const TONES = {
  blue: "bg-blue-50 text-blue-600",
  brand: "bg-brand-50 text-brand-500",
  green: "bg-success-soft text-success",
  amber: "bg-amber-50 text-amber-600",
};
export type StatTone = keyof typeof TONES;

/** One headline number with a line under it. */
export function StatCard({
  icon,
  tone,
  label,
  value,
  note,
}: {
  icon: string;
  tone: StatTone;
  label: string;
  value: number;
  note: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line-soft bg-white p-4">
      <div className="flex items-center gap-3">
        <span className={`flex size-9 items-center justify-center rounded-lg ${TONES[tone]}`}>
          <Icon name={icon} className="size-[18px]" />
        </span>
        <h2 className="text-sm text-muted">{label}</h2>
      </div>
      <p className="text-3xl font-semibold text-ink">{value.toLocaleString("en-IN")}</p>
      <p className="text-xs text-subtle">{note}</p>
    </div>
  );
}
