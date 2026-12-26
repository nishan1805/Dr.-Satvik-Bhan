"use client";

import { useState } from "react";
import { Controller } from "react-hook-form";
import {
  Button,
  FileUpload,
  FormError,
  Icon,
  Modal,
  ModalFooter,
  useFilePreview,
} from "@/components";
import { GALLERY_UPLOAD } from "@/constants";
import { GALLERY_MESSAGES } from "@/messages";
import { useUploadForm } from "../hooks/use-gallery";
import { PhotoCardFields, VisibleField } from "./photo-dialogs";

type State = ReturnType<typeof useUploadForm>;

function QueueRow({ state, index, file }: { state: State; index: number; file: File }) {
  const preview = useFilePreview(file);
  const errors = state.form.formState.errors.photos?.[index];
  return (
    <PhotoCardFields
      source={preview}
      isLocal
      fileName={file.name}
      size={file.size}
      type={file.type}
      title={{ error: errors?.title?.message, ...state.form.register(`photos.${index}.title`) }}
      altText={{
        error: errors?.altText?.message,
        ...state.form.register(`photos.${index}.altText`),
      }}
      action={
        <button
          type="button"
          aria-label={GALLERY_MESSAGES.removeFile(file.name)}
          onClick={() => state.queue.remove(index)}
          className="flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-hover"
        >
          <Icon name="trash" className="size-4" />
        </button>
      }
    />
  );
}

function UploadFields({ state }: { state: State }) {
  const { queue, rejected, action, form } = state;
  return (
    <div className="flex flex-col gap-4 px-6 py-5">
      <FormError message={action.errorMessage} />
      <FileUpload
        labels={{
          drop: GALLERY_MESSAGES.drop,
          browse: GALLERY_MESSAGES.browse,
          hint: GALLERY_MESSAGES.dropHint,
        }}
        accept={GALLERY_UPLOAD.types.join(",")}
        onFiles={state.addFiles}
      />
      {rejected.length > 0 && (
        <ul role="alert" className="text-xs text-danger">
          {rejected.map((file, index) => (
            <li key={index}>{GALLERY_MESSAGES.rejected(file.name, file.reason)}</li>
          ))}
        </ul>
      )}
      {queue.fields.length > 0 && (
        <p aria-live="polite" className="text-xs font-medium text-text">
          {GALLERY_MESSAGES.ready(queue.fields.length)}
        </p>
      )}
      {queue.fields.map((field, index) => (
        <QueueRow key={field.id} state={state} index={index} file={field.file} />
      ))}
      <Controller
        control={form.control}
        name="isVisible"
        render={({ field }) => (
          <VisibleField
            hint={GALLERY_MESSAGES.showHint}
            isOn={field.value}
            onChange={field.onChange}
          />
        )}
      />
    </div>
  );
}

function UploadDialog({ onClose }: { onClose: () => void }) {
  const state = useUploadForm(onClose);
  const { isSubmitting } = state.form.formState;
  return (
    // Closing while files are on their way would leave them half sent.
    <Modal title={GALLERY_MESSAGES.upload} onClose={() => !isSubmitting && onClose()}>
      <form method="post" noValidate onSubmit={state.submit}>
        <UploadFields state={state} />
        <ModalFooter>
          <Button variant="secondary" size="medium" disabled={isSubmitting} onClick={onClose}>
            {GALLERY_MESSAGES.cancel}
          </Button>
          <Button
            type="submit"
            size="medium"
            disabled={isSubmitting || !state.queue.fields.length}
            aria-busy={isSubmitting}
          >
            {isSubmitting ? GALLERY_MESSAGES.uploading : GALLERY_MESSAGES.upload}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}

/** The "Upload photos" button of the page header. */
export function UploadPhotosButton() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button size="medium" onClick={() => setIsOpen(true)}>
        <Icon name="upload" />
        {GALLERY_MESSAGES.upload}
      </Button>
      {isOpen && <UploadDialog onClose={() => setIsOpen(false)} />}
    </>
  );
}
