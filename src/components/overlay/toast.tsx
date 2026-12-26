"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { TOAST_DURATION_MS } from "@/constants";
import { Icon } from "../icon";

const TONES = {
  success: { badge: "bg-success-soft text-success", icon: "check" },
  error: { badge: "bg-danger-soft text-danger", icon: "close" },
} as const;

type Tone = keyof typeof TONES;
type Toast = { id: number; message: string; tone: Tone };

const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => {});

/** Shows a short message that goes away by itself. */
export const useToast = () => useContext(ToastContext);

/** Holds the toasts of everything inside it. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const lastId = useRef(0);
  const show = useCallback((message: string, tone: Tone = "success") => {
    const id = ++lastId.current;
    setToasts((list) => [...list, { id, message, tone }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), TOAST_DURATION_MS);
  }, []);
  // Re-opening the popover keeps it above dialogs that were opened after it.
  useEffect(() => {
    listRef.current?.hidePopover();
    if (toasts.length) listRef.current?.showPopover();
  }, [toasts]);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        ref={listRef}
        popover="manual"
        role="status"
        className="inset-auto bottom-4 right-4 m-0 overflow-visible border-0 bg-transparent p-0"
      >
        <div className="flex flex-col items-end gap-2">
          {toasts.map((toast) => (
            <p
              key={toast.id}
              className="flex max-w-[min(360px,calc(100vw-2rem))] items-center gap-2.5 rounded-[10px] border border-line-soft bg-white py-2.5 pl-3.5 pr-4 text-[13px] font-medium text-text shadow-popover"
            >
              <span
                className={`flex size-[22px] shrink-0 items-center justify-center rounded-full ${TONES[toast.tone].badge}`}
              >
                <Icon name={TONES[toast.tone].icon} className="size-3.5" />
              </span>
              {toast.message}
            </p>
          ))}
        </div>
      </div>
    </ToastContext.Provider>
  );
}
