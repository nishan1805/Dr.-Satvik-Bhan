"use client";

import { useId, type ReactNode } from "react";
import { UI_MESSAGES } from "@/messages";
import { Icon } from "../icon";
import { useModalDialog } from "./use-modal-dialog";

const SIDES = {
  left: "mr-auto max-w-[280px] border-r",
  right: "ml-auto max-w-[524px] border-l",
} as const;

/** Panel that slides over one side of the screen. Mount it to open it. */
export function Drawer({
  label,
  side = "right",
  header,
  footer,
  onClose,
  children,
}: {
  label: string;
  side?: keyof typeof SIDES;
  header?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useModalDialog();
  const labelId = useId();
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => !event.currentTarget.open && onClose()}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className={`my-0 h-dvh max-h-none w-full border-line-soft bg-white p-0 text-text shadow-modal backdrop:bg-black/40 ${SIDES[side]}`}
    >
      <div className="flex h-full flex-col">
        <span id={labelId} className="sr-only">
          {label}
        </span>
        {header && (
          <header className="flex items-start justify-between gap-3 border-b border-line-soft py-4 pl-6 pr-3">
            <div className="min-w-0 pt-1">{header}</div>
            <button
              type="button"
              onClick={onClose}
              aria-label={UI_MESSAGES.close}
              className="flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-hover"
            >
              <Icon name="close" />
            </button>
          </header>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer && (
          <footer className="flex justify-end border-t border-line-soft px-6 py-3.5">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  );
}
