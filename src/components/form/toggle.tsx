"use client";

/** An on / off switch. */
export function Toggle({
  label,
  isOn,
  disabled,
  onChange,
}: {
  label: string;
  isOn: boolean;
  disabled?: boolean;
  onChange: (isOn: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!isOn)}
      className="flex h-11 w-12 shrink-0 items-center justify-center rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-60"
    >
      <span
        className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${isOn ? "bg-brand-500" : "bg-field"}`}
      >
        <span
          className={`size-5 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none ${isOn ? "translate-x-5" : ""}`}
        />
      </span>
    </button>
  );
}
