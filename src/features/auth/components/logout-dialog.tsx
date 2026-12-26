"use client";

import { ConfirmDialog } from "@/components";
import { AUTH_MESSAGES } from "@/messages";
import { useAuthLogout } from "../hooks/use-auth-logout";

/** Confirms before signing out. */
export function LogoutDialog({ onClose }: { onClose: () => void }) {
  const { logOut, isPending, errorMessage } = useAuthLogout();
  return (
    <ConfirmDialog
      title={AUTH_MESSAGES.logOutTitle}
      description={AUTH_MESSAGES.logOutBody}
      error={errorMessage}
      labels={{
        confirm: AUTH_MESSAGES.logOut,
        pending: AUTH_MESSAGES.loggingOut,
        cancel: AUTH_MESSAGES.cancel,
      }}
      isPending={isPending}
      onConfirm={logOut}
      onClose={onClose}
    />
  );
}
