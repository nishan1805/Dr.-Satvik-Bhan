"use client";

import type { ReactNode } from "react";
import { Button } from "../button";
import { Modal, ModalFooter } from "./modal";

/** Asks before an action. While `isPending`, both buttons are locked and it stays open. */
export function ConfirmDialog({
  title,
  description,
  error,
  labels,
  isPending,
  tone = "primary",
  children,
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  error?: string;
  labels: { confirm: string; pending: string; cancel: string };
  isPending: boolean;
  tone?: "primary" | "danger";
  /** Extra detail under the description, such as what will be lost. */
  children?: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal title={title} onClose={() => !isPending && onClose()}>
      <div className="flex flex-col gap-2 px-6 py-5 text-sm">
        <p className="text-text">{description}</p>
        {children}
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
      </div>
      <ModalFooter>
        <Button variant="secondary" size="medium" disabled={isPending} onClick={onClose}>
          {labels.cancel}
        </Button>
        <Button
          variant={tone}
          size="medium"
          disabled={isPending}
          aria-busy={isPending}
          onClick={onConfirm}
        >
          {isPending ? labels.pending : labels.confirm}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
