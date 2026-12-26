"use client";

import { useEffect, useRef, useState, type KeyboardEvent, useCallback, useId } from "react";
import { PopoverPanel, usePopover } from "@/components/overlay/popover";
import { addDays, addMonths, formatDay, formatMonth, monthGrid, toLocalDate } from "@/lib/date";
import { UI_MESSAGES } from "@/messages";
import { Icon } from "../icon";
import { PickerTrigger, type PickerVariant } from "./picker-trigger";

const NAV =
  "flex size-11 items-center justify-center rounded-lg text-muted hover:bg-hover sm:size-9";

/** Arrow keys move by a day or a week, Page Up and Down by a month. */
function keyTarget(key: string, day: string): string | null {
  const days: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  if (key in days) return addDays(day, days[key]);
  if (key === "PageUp") return addMonths(day, -1);
  return key === "PageDown" ? addMonths(day, 1) : null;
}

function useFocusedDay(start: string) {
  const [focused, setFocused] = useState(start);
  const gridRef = useRef<HTMLDivElement>(null);
  const byKeyboard = useRef(false);
  useEffect(() => {
    if (!byKeyboard.current) return;
    byKeyboard.current = false;
    gridRef.current?.querySelector<HTMLElement>(`[data-day="${focused}"]`)?.focus();
  }, [focused]);
  const onKeyDown = (event: KeyboardEvent) => {
    const next = keyTarget(event.key, focused);
    if (!next) return;
    event.preventDefault();
    byKeyboard.current = true;
    setFocused(next);
  };
  return { focused, setFocused, gridRef, onKeyDown };
}

function DayButton({
  day,
  isSelected,
  isToday,
  isFocused,
  isDisabled,
  onPick,
}: {
  day: string;
  isSelected: boolean;
  isToday: boolean;
  isFocused: boolean;
  isDisabled: boolean;
  onPick: (day: string) => void;
}) {
  const look = isSelected
    ? "bg-brand-500 font-semibold text-white"
    : `text-text hover:bg-brand-50 ${isToday ? "font-semibold text-brand-500 ring-1 ring-inset ring-brand-500" : ""}`;
  return (
    <button
      type="button"
      data-day={day}
      data-autofocus={isFocused || undefined}
      tabIndex={isFocused ? 0 : -1}
      aria-label={formatDay(day)}
      aria-pressed={isSelected}
      disabled={isDisabled}
      onClick={() => onPick(day)}
      className={`flex size-10 items-center justify-center rounded-lg text-[13px] disabled:opacity-30 sm:size-9 ${look}`}
    >
      {Number(day.slice(8))}
    </button>
  );
}

/** One month of days to pick from. */
function Calendar({
  value,
  min,
  onPick,
}: {
  value?: string;
  min?: string;
  onPick: (day: string) => void;
}) {
  const today = toLocalDate(new Date());
  const { focused, setFocused, gridRef, onKeyDown } = useFocusedDay(value ?? today);
  const { blanks, days } = monthGrid(focused);
  return (
    <div className="p-1">
      <div className="flex items-center justify-between">
        <button
          type="button"
          className={NAV}
          aria-label={UI_MESSAGES.previousMonth}
          onClick={() => setFocused(addMonths(focused, -1))}
        >
          <Icon name="chevron-left" className="size-3.5" />
        </button>
        <p aria-live="polite" className="text-sm font-semibold text-text">
          {formatMonth(focused)}
        </p>
        <button
          type="button"
          className={NAV}
          aria-label={UI_MESSAGES.nextMonth}
          onClick={() => setFocused(addMonths(focused, 1))}
        >
          <Icon name="chevron-left" className="size-3.5 rotate-180" />
        </button>
      </div>
      <div
        ref={gridRef}
        onKeyDown={onKeyDown}
        className="grid grid-cols-7 justify-items-center gap-0.5"
      >
        {UI_MESSAGES.weekdays.map((name) => (
          <span key={name} aria-hidden className="py-1.5 text-[11px] font-semibold text-subtle">
            {name}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, index) => (
          <span key={`blank-${index}`} />
        ))}
        {days.map((day) => (
          <DayButton
            key={day}
            day={day}
            isSelected={day === value}
            isToday={day === today}
            isFocused={day === focused}
            isDisabled={Boolean(min && day < min)}
            onPick={onPick}
          />
        ))}
      </div>
    </div>
  );
}

/** Picks a day from a calendar. Exchanges "YYYY-MM-DD". */
export function DatePicker({
  label,
  value,
  min,
  onChange,
  variant = "field",
  clearable,
  error,
  required,
}: {
  label: string;
  value?: string;
  min?: string;
  onChange: (day?: string) => void;
  variant?: PickerVariant;
  clearable?: boolean;
  error?: string;
  required?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  const { rootRef, triggerRef, panelRef, onBlur } = usePopover(isOpen, close);
  const id = useId();
  const pick = (day?: string) => {
    close();
    triggerRef.current?.focus();
    onChange(day);
  };
  return (
    <div ref={rootRef} onBlur={onBlur} className={variant === "field" ? "w-full" : ""}>
      <PickerTrigger
        ref={triggerRef}
        id={id}
        label={label}
        valueLabel={value ? formatDay(value) : UI_MESSAGES.selectDate}
        variant={variant}
        isOpen={isOpen}
        icon="calendar"
        error={error}
        required={required}
        aria-haspopup="dialog"
        onClick={() => setIsOpen((open) => !open)}
      />
      {isOpen && (
        <PopoverPanel ref={panelRef} role="dialog" aria-label={label} className="w-max">
          <Calendar value={value} min={min} onPick={pick} />
          {clearable && value && (
            <button
              type="button"
              onClick={() => pick(undefined)}
              className="min-h-11 w-full rounded-lg text-xs font-medium text-brand-500 hover:bg-hover sm:min-h-8"
            >
              {UI_MESSAGES.clearDate}
            </button>
          )}
        </PopoverPanel>
      )}
    </div>
  );
}
