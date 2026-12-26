"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { Controller } from "react-hook-form";
import {
  Button,
  ConfirmDialog,
  FormError,
  Modal,
  ModalFooter,
  TextInput,
  Toggle,
  type TextInputProps,
} from "@/components";
import { IMAGE_TYPE_LABELS } from "@/constants/enum";
import { GALLERY_API } from "@/constants/paths";
import type { GalleryPhoto } from "@/constants/schema-gallery";
import { apiDelete } from "@/lib/api-client";
import { useApiAction } from "@/lib/use-list";
import { formatFileSize } from "@/lib/utils";
import { GALLERY_MESSAGES } from "@/messages";
import { usePhotoForm } from "../hooks/use-gallery";

/** One file with its thumbnail, name and the two texts; shared by upload and edit. */
export function PhotoCardFields({
  source,
  isLocal,
  fileName,
  size,
  type,
  action,
  title,
  altText,
}: {
  source: string | null;
  isLocal?: boolean;
  fileName: string;
  size: number;
  type: string;
  action?: ReactNode;
  title: Omit<TextInputProps, "label">;
  altText: Omit<TextInputProps, "label">;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-line-soft bg-panel p-3">
      <div className="flex items-center gap-3 rounded-md bg-white p-2">
        {source ? (
          <Image
            src={source}
            alt=""
            width={64}
            height={48}
            unoptimized={isLocal}
            className="h-12 w-16 rounded object-cover"
          />
        ) : (
          <span className="h-12 w-16 rounded bg-neutral-soft" />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-text">{fileName}</p>
          <p className="text-[11px] text-subtle">
            {GALLERY_MESSAGES.fileFacts(formatFileSize(size), IMAGE_TYPE_LABELS[type] ?? type)}
          </p>
        </div>
        {action}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextInput compact label={GALLERY_MESSAGES.titleField} {...title} />
        <TextInput compact label={GALLERY_MESSAGES.altField} {...altText} />
      </div>
    </div>
  );
}

/** The "Show on website" row. */
export function VisibleField({
  hint,
  isOn,
  onChange,
}: {
  hint: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-text">{GALLERY_MESSAGES.show}</p>
        <p className="text-[11px] text-subtle">{hint}</p>
      </div>
      <Toggle label={GALLERY_MESSAGES.show} isOn={isOn} onChange={onChange} />
    </div>
  );
}

/** Confirms before a photo and its file are removed. */
export function DeletePhotoDialog({
  photo,
  onDeleted,
  onClose,
}: {
  photo: GalleryPhoto;
  onDeleted: () => void;
  onClose: () => void;
}) {
  const { run, isPending, errorMessage } = useApiAction({ inForm: true });
  const remove = async () => {
    const result = await run(() => apiDelete(GALLERY_API.photo(photo.id), {}));
    if (result.ok) onDeleted();
  };
  return (
    <ConfirmDialog
      title={GALLERY_MESSAGES.deleteTitle}
      description={GALLERY_MESSAGES.deleteOne(photo.title)}
      tone="danger"
      labels={{
        confirm: GALLERY_MESSAGES.deletePhoto,
        pending: GALLERY_MESSAGES.deleting,
        cancel: GALLERY_MESSAGES.cancel,
      }}
      isPending={isPending}
      error={errorMessage}
      onConfirm={remove}
      onClose={onClose}
    />
  );
}

function EditFields({
  photo,
  state,
}: {
  photo: GalleryPhoto;
  state: ReturnType<typeof usePhotoForm>;
}) {
  const { form, action } = state;
  const { errors } = form.formState;
  return (
    <div className="flex flex-col gap-4 px-6 py-5">
      <FormError message={action.errorMessage} />
      <PhotoCardFields
        source={photo.url}
        fileName={photo.fileName}
        size={photo.sizeBytes}
        type={photo.mimeType}
        title={{ error: errors.title?.message, ...form.register("title") }}
        altText={{ error: errors.altText?.message, ...form.register("altText") }}
      />
      <Controller
        control={form.control}
        name="isVisible"
        render={({ field }) => (
          <VisibleField
            hint={GALLERY_MESSAGES.showOneHint}
            isOn={field.value}
            onChange={field.onChange}
          />
        )}
      />
    </div>
  );
}

/** Changes a photo's title, alt text and visibility. */
export function EditPhotoDialog({ photo, onClose }: { photo: GalleryPhoto; onClose: () => void }) {
  const state = usePhotoForm(photo, onClose);
  const [isDeleting, setIsDeleting] = useState(false);
  const { isSubmitting } = state.form.formState;
  return (
    <Modal title={GALLERY_MESSAGES.editTitle} onClose={onClose}>
      <form method="post" noValidate onSubmit={state.submit}>
        <EditFields photo={photo} state={state} />
        <ModalFooter>
          <button
            type="button"
            onClick={() => setIsDeleting(true)}
            className="min-h-11 text-[13px] font-medium text-danger sm:mr-auto"
          >
            {GALLERY_MESSAGES.deletePhoto}
          </button>
          <Button variant="secondary" size="medium" onClick={onClose}>
            {GALLERY_MESSAGES.cancel}
          </Button>
          <Button type="submit" size="medium" disabled={isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting ? GALLERY_MESSAGES.saving : GALLERY_MESSAGES.save}
          </Button>
        </ModalFooter>
      </form>
      {isDeleting && (
        <DeletePhotoDialog photo={photo} onDeleted={onClose} onClose={() => setIsDeleting(false)} />
      )}
    </Modal>
  );
}
