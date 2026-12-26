"use client";

import Image from "next/image";
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { UI_MESSAGES } from "@/messages";

/** Action row at the bottom of a modal. */
export function ModalFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col-reverse gap-2.5 border-t border-line-soft bg-panel px-6 py-3.5 sm:flex-row sm:justify-end">
      {children}
    </div>
  );
}

/**
 * Modal built on the native <dialog>, which provides the focus trap, Esc to close and focus
 * return. Mount it to open it.
 */
export function Modal({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // A layout effect closes the dialog while it is still in the page, so focus returns.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Start on the first field instead of the close button.
    dialog?.querySelector<HTMLElement>("input, select, textarea")?.focus();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // The browser may close it anyway, for example on a second Esc.
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[480px] overflow-y-auto rounded-[14px] border border-line-soft bg-white p-0 shadow-modal backdrop:bg-black/40"
    >
      <header className="flex items-start justify-between gap-3 border-b border-line-soft py-4 pl-6 pr-3">
        <div className="flex flex-col gap-1 pt-1">
          <h2 id={titleId} className="text-[17px] font-semibold text-text">
            {title}
          </h2>
          {description && <p className="text-xs text-subtle">{description}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={UI_MESSAGES.close}
          className="flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-hover"
        >
          <Image src="/assets/icons/close.svg" alt="" width={16} height={16} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
