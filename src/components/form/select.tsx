"use client";

import { useCallback, useId, useState } from "react";
import { PopoverPanel, usePopover } from "@/components/overlay/popover";
import { OptionList, useListNavigation, type SelectOption } from "./option-list";
import { PickerTrigger, type PickerVariant } from "./picker-trigger";

export type { SelectOption } from "./option-list";

function SelectList({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: SelectOption[];
  value: string;
  onPick: (value: string) => void;
}) {
  const id = useId();
  const pick = (index: number) => onPick(options[index].value);
  const start = options.findIndex((option) => option.value === value);
  const { active, setActive, onKeyDown } = useListNavigation(options.length, pick, { start });
  return (
    <OptionList
      id={id}
      data-autofocus
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={`${id}-${active}`}
      onKeyDown={onKeyDown}
      options={options}
      selected={value}
      active={active}
      onActive={setActive}
      onPick={pick}
    />
  );
}

/** Dropdown for a short fixed list. A list that comes from the API uses `SearchSelect`. */
export function Select({
  label,
  options,
  value,
  onChange,
  variant = "field",
  icon,
  error,
  required,
  disabled,
}: {
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  variant?: PickerVariant;
  icon?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  const { rootRef, triggerRef, panelRef, onBlur } = usePopover(isOpen, close);
  const id = useId();
  const pick = (next: string) => {
    close();
    triggerRef.current?.focus();
    if (next !== value) onChange(next);
  };
  return (
    <div ref={rootRef} onBlur={onBlur} className={variant === "field" ? "w-full" : ""}>
      <PickerTrigger
        ref={triggerRef}
        id={id}
        label={label}
        valueLabel={options.find((option) => option.value === value)?.label ?? ""}
        variant={variant}
        isOpen={isOpen}
        icon={icon}
        error={error}
        required={required}
        disabled={disabled}
        aria-busy={disabled}
        aria-haspopup="listbox"
        onClick={() => setIsOpen((open) => !open)}
      />
      {isOpen && (
        <PopoverPanel ref={panelRef} className="w-max">
          <SelectList label={label} options={options} value={value} onPick={pick} />
        </PopoverPanel>
      )}
    </div>
  );
}
