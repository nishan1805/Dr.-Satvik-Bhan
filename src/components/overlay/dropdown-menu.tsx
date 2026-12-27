"use client";

import { useCallback, useEffect, useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { PopoverPanel, usePopover } from "./popover";

// Also matches `menuitemradio`.
const ITEM_SELECTOR = '[role^="menuitem"]';

/** Look of one menu item; items are buttons or links with `role="menuitem"`. */
export const MENU_ITEM_CLASS =
  "flex min-h-11 w-full items-center gap-2 rounded-md px-2.5 text-left text-[13px] outline-none hover:bg-hover focus-visible:bg-hover sm:min-h-9";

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

/**
 * Button that opens a menu. `children` receives `close`; items need `role="menuitem"`.
 */
export function DropdownMenu({
  label,
  trigger,
  header,
  width = "w-[236px]",
  children,
}: {
  label: string;
  trigger: ReactNode;
  header?: ReactNode;
  /** Width class of the menu. */
  width?: string;
  children: (close: () => void) => ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  const { rootRef, triggerRef, panelRef, onBlur } = usePopover(isOpen, close, "end");
  const menuId = useId();
  const triggerId = useId();
  useEffect(() => {
    if (isOpen) rootRef.current?.querySelector<HTMLElement>(ITEM_SELECTOR)?.focus();
  }, [isOpen, rootRef]);
  // Choosing an item returns focus to the trigger, so a modal opened from it can restore it.
  const select = () => {
    close();
    document.getElementById(triggerId)?.focus();
  };
  return (
    <div ref={rootRef} onBlur={onBlur}>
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
        <PopoverPanel ref={panelRef} className={width}>
          {header}
          <div
            id={menuId}
            role="menu"
            aria-label={label}
            onKeyDown={(event) => (event.key === "Tab" ? close() : moveFocus(event))}
          >
            {children(select)}
          </div>
        </PopoverPanel>
      )}
    </div>
  );
}
