"use client";

import { ConfirmDialog } from "@/components";
import { BANNER_PLACEMENT_LABELS } from "@/constants/enum";
import { BANNERS_API } from "@/constants/paths";
import type { Banner } from "@/constants/schema-banners";
import { apiDelete } from "@/lib/api-client";
import { BANNERS_MESSAGES } from "@/messages";
import { useBannerAction } from "../hooks/use-banners";

/** "Publish & pause previous?" The description is the server's message. */
export function ReplaceDialog({
  message,
  isPending,
  onConfirm,
  onClose,
}: {
  message: string;
  isPending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <ConfirmDialog
      title={BANNERS_MESSAGES.replaceTitle}
      description={message}
      labels={{
        confirm: BANNERS_MESSAGES.replaceConfirm,
        pending: BANNERS_MESSAGES.replacing,
        cancel: BANNERS_MESSAGES.cancel,
      }}
      isPending={isPending}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      <div className="mt-2 rounded-lg border border-brand-500/25 bg-brand-50 p-3.5 text-xs">
        <p className="font-semibold text-brand-700">{BANNERS_MESSAGES.replaceNoteTitle}</p>
        <p className="mt-1 text-text">{BANNERS_MESSAGES.replaceNote}</p>
      </div>
    </ConfirmDialog>
  );
}

/** Says exactly what will be removed before deleting. */
export function DeleteBannersDialog({
  banners,
  onDeleted,
  onClose,
}: {
  banners: Banner[];
  onDeleted: () => void;
  onClose: () => void;
}) {
  const { run, isPending, errorMessage } = useBannerAction({ inForm: true });
  const [first] = banners;
  const remove = async () => {
    const ids = banners.map((banner) => banner.id);
    const result = await run(() => apiDelete(BANNERS_API.bulk, { ids }));
    if (result.ok) onDeleted();
  };
  return (
    <ConfirmDialog
      title={BANNERS_MESSAGES.deleteTitle(banners.length)}
      description={
        banners.length === 1 && first
          ? BANNERS_MESSAGES.deleteOne(first.name, BANNER_PLACEMENT_LABELS[first.placement])
          : BANNERS_MESSAGES.deleteMany(banners.length)
      }
      tone="danger"
      labels={{
        confirm: BANNERS_MESSAGES.deleteConfirm(banners.length),
        pending: BANNERS_MESSAGES.deleting,
        cancel: BANNERS_MESSAGES.cancel,
      }}
      isPending={isPending}
      error={errorMessage}
      onConfirm={remove}
      onClose={onClose}
    >
      <div className="mt-2 rounded-lg border border-danger/30 bg-danger-soft p-3.5 text-xs">
        <p className="font-semibold text-danger">{BANNERS_MESSAGES.deleteNoteTitle}</p>
        <ul className="mt-1.5 list-disc pl-4 text-text">
          {BANNERS_MESSAGES.deleteWarnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      </div>
    </ConfirmDialog>
  );
}
