"use client";

import { Alert, Button, Modal, ModalFooter, PasswordInput } from "@/components";
import { AUTH_MESSAGES } from "@/messages";
import { useAuthChangePassword } from "../hooks/use-auth-change-password";

function ChangePasswordFields({ state }: { state: ReturnType<typeof useAuthChangePassword> }) {
  const { register, formState } = state.form;
  const { errors } = formState;
  return (
    <div className="flex flex-col gap-4 px-6 py-5">
      {state.alert && <Alert {...state.alert} />}
      <PasswordInput
        compact
        label={AUTH_MESSAGES.currentPassword}
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...register("currentPassword")}
      />
      <PasswordInput
        compact
        label={AUTH_MESSAGES.newPassword}
        autoComplete="new-password"
        hint={AUTH_MESSAGES.minimumHint}
        error={errors.password?.message}
        {...register("password", { deps: ["confirmPassword"] })}
      />
      <PasswordInput
        compact
        label={AUTH_MESSAGES.confirmNewPassword}
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
    </div>
  );
}

/** "Change password" modal opened from the profile menu. */
export function ChangePasswordDialog({
  roleLabel,
  onClose,
}: {
  roleLabel: string;
  onClose: () => void;
}) {
  const state = useAuthChangePassword();
  return (
    <Modal
      title={AUTH_MESSAGES.changeTitle}
      description={AUTH_MESSAGES.changeIntro(roleLabel)}
      // Once changed there is no session left, so closing also leads to sign-in.
      onClose={state.doneMessage ? state.goToLogin : onClose}
    >
      {state.doneMessage ? (
        <>
          <p role="status" className="px-6 py-5 text-sm text-text">
            {state.doneMessage}
          </p>
          <ModalFooter>
            <Button size="medium" onClick={state.goToLogin}>
              {AUTH_MESSAGES.signInAgain}
            </Button>
          </ModalFooter>
        </>
      ) : (
        <form method="post" noValidate onSubmit={state.submit}>
          <ChangePasswordFields state={state} />
          <ModalFooter>
            <Button variant="secondary" size="medium" onClick={onClose}>
              {AUTH_MESSAGES.cancel}
            </Button>
            <Button type="submit" size="medium" disabled={state.isSubmitting}>
              {state.isSubmitting ? AUTH_MESSAGES.updating : AUTH_MESSAGES.updatePassword}
            </Button>
          </ModalFooter>
        </form>
      )}
    </Modal>
  );
}
