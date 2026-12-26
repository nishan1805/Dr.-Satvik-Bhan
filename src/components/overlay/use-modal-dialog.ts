"use client";

import { useLayoutEffect, useRef } from "react";

/** Opens a native <dialog> as modal for as long as it is mounted. */
export function useModalDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  // A layout effect closes the dialog while it is still in the page, so focus returns.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Start on the chosen radio, else the first field, instead of the close button.
    const field =
      dialog?.querySelector<HTMLElement>("input[type=radio]:checked") ??
      dialog?.querySelector<HTMLElement>(
        "input:not([type=radio], [type=file]), textarea, [aria-haspopup]",
      );
    field?.focus();
    return () => dialog?.close();
  }, []);
  return ref;
}
