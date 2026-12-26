"use client";

import { useLayoutEffect, useRef } from "react";

/** Opens a native <dialog> as modal for as long as it is mounted. */
export function useModalDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  // A layout effect closes the dialog while it is still in the page, so focus returns.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Start on the first field instead of the close button.
    dialog?.querySelector<HTMLElement>("input, textarea, [aria-haspopup]")?.focus();
    return () => dialog?.close();
  }, []);
  return ref;
}
