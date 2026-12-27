"use client";

import { Toggle } from "./toggle";

/** A labelled on / off setting, with its explanation if it has one. */
export function SwitchRow({
  label,
  hint,
  isOn,
  onChange,
}: {
  label: string;
  hint?: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line-soft pt-3">
      <div className="flex flex-col">
        <span className="text-sm font-medium text-text">{label}</span>
        {hint && <span className="text-xs text-subtle">{hint}</span>}
      </div>
      <Toggle label={label} isOn={isOn} onChange={onChange} />
    </div>
  );
}
