"use client";

import {
  useEffect,
  useRef,
  useLayoutEffect,
  type FocusEvent,
  type HTMLAttributes,
  type Ref,
} from "react";

/** Closes a popover on an outside press or Esc, and returns focus to its trigger on Esc. */
function useDismiss(isOpen: boolean, close: () => void) {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const onPress = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Otherwise a dialog around the popover would close as well.
      event.preventDefault();
      close();
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPress);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPress);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, close]);
  return { rootRef, triggerRef };
}

const GAP = 8;

/** Puts the panel under its trigger, or above it when there is more room there. */
function place(trigger: HTMLElement, panel: HTMLElement, align: "start" | "end"): void {
  const anchor = trigger.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = panel;
  const fitsBelow = anchor.bottom + GAP + height <= window.innerHeight - GAP;
  const above = anchor.top - GAP - height;
  const top = fitsBelow ? anchor.bottom + GAP : above >= GAP ? above : window.innerHeight - height;
  const left = align === "start" ? anchor.left : anchor.right - width;
  panel.style.top = `${Math.max(GAP, top)}px`;
  panel.style.left = `${Math.max(GAP, Math.min(left, window.innerWidth - width - GAP))}px`;
  panel.style.minWidth = `${anchor.width}px`;
}

/**
 * Behaviour of a floating panel. It opens in the browser's top layer, so a modal or a scrolling
 * drawer cannot cut it off. Mark the element to focus on opening with `data-autofocus`.
 */
export function usePopover(isOpen: boolean, close: () => void, align: "start" | "end" = "start") {
  const { rootRef, triggerRef } = useDismiss(isOpen, close);
  const panelRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const trigger = triggerRef.current;
    if (!isOpen || !panel || !trigger) return;
    panel.showPopover();
    const update = () => place(trigger, panel, align);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(panel);
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    panel.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [isOpen, align, triggerRef]);
  // Tabbing away closes it.
  const onBlur = (event: FocusEvent) => {
    const next = event.relatedTarget;
    if (isOpen && next && !rootRef.current?.contains(next)) close();
  };
  return { rootRef, triggerRef, panelRef, onBlur };
}

/** The floating box of a dropdown or picker. Use with `usePopover`. */
export function PopoverPanel({
  className = "",
  ref,
  ...props
}: HTMLAttributes<HTMLDivElement> & { ref: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={ref}
      popover="manual"
      // Lets a press on the panel keep focus inside it.
      tabIndex={-1}
      className={`fixed inset-auto m-0 max-w-[calc(100vw-1rem)] rounded-xl border border-line-soft bg-white p-1.5 text-text shadow-popover outline-none ${className}`}
      {...props}
    />
  );
}
