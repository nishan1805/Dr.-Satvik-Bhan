"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

const ITEM_SELECTOR = '[role="menuitem"]';

/** Moves focus between menu items with the arrow, Home and End keys. */
function moveFocus(event: KeyboardEvent<HTMLDivElement>): void {
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>(ITEM_SELECTOR)];
  const index = items.indexOf(document.activeElement as HTMLElement);
  const targets: Record<string, number> = {
    ArrowDown: (index + 1) % items.length,
    ArrowUp: (index - 1 + items.length) % items.length,
    Home: 0,
    End: items.length - 1,
  };
  if (!(event.key in targets)) return;
  event.preventDefault();
  items[targets[event.key]]?.focus();
}

/** Closes the menu on an outside press or Esc, and returns focus on Esc. */
function useDismiss(isOpen: boolean, close: () => void) {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const onPress = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPress);
    document.addEventListener("keydown", onKey);
    rootRef.current?.querySelector<HTMLElement>(ITEM_SELECTOR)?.focus();
    return () => {
      document.removeEventListener("pointerdown", onPress);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, close]);
  return { rootRef, triggerRef };
}

/**
 * Button that opens a menu. `children` receives `close`; items need `role="menuitem"`.
 */
export function DropdownMenu({
  label,
  trigger,
  header,
  children,
}: {
  label: string;
  trigger: ReactNode;
  header?: ReactNode;
  children: (close: () => void) => ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  const { rootRef, triggerRef } = useDismiss(isOpen, close);
  const menuId = useId();
  const triggerId = useId();
  // Choosing an item returns focus to the trigger, so a modal opened from it can restore it.
  const select = () => {
    close();
    document.getElementById(triggerId)?.focus();
  };
  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        className="flex min-h-11 items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => setIsOpen((value) => !value)}
      >
        {trigger}
      </button>
      {isOpen && (
        <div className="absolute right-0 top-full z-20 mt-2 w-[236px] rounded-[10px] border border-line-soft bg-white p-1.5 shadow-popover">
          {header}
          <div
            id={menuId}
            role="menu"
            aria-label={label}
            onKeyDown={(event) => (event.key === "Tab" ? close() : moveFocus(event))}
          >
            {children(select)}
          </div>
        </div>
      )}
    </div>
  );
}
