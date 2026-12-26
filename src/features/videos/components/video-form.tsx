"use client";

import Image from "next/image";
import { useState } from "react";
import { Controller, useWatch } from "react-hook-form";
import {
  Button,
  ConfirmDialog,
  FormError,
  Icon,
  Modal,
  ModalFooter,
  Skeleton,
  TextInput,
  Toggle,
} from "@/components";
import { VIDEOS_API } from "@/constants/paths";
import type { Video, VideoPreview } from "@/constants/schema-videos";
import { apiDelete } from "@/lib/api-client";
import { VIDEOS_MESSAGES } from "@/messages";
import { useVideoAction, useVideoForm } from "../hooks/use-videos";

/** Says what will happen before a video is removed. */
export function DeleteVideoDialog({
  video,
  onDeleted,
  onClose,
}: {
  video: Video;
  onDeleted: () => void;
  onClose: () => void;
}) {
  const { run, isPending, errorMessage } = useVideoAction({ inForm: true });
  const remove = async () => {
    const result = await run(() => apiDelete(VIDEOS_API.video(video.id), {}));
    if (result.ok) onDeleted();
  };
  return (
    <ConfirmDialog
      title={VIDEOS_MESSAGES.deleteTitle}
      description={VIDEOS_MESSAGES.deleteOne(video.title)}
      tone="danger"
      labels={{
        confirm: VIDEOS_MESSAGES.deleteVideo,
        pending: VIDEOS_MESSAGES.deleting,
        cancel: VIDEOS_MESSAGES.cancel,
      }}
      isPending={isPending}
      error={errorMessage}
      onConfirm={remove}
      onClose={onClose}
    >
      <div className="mt-2 rounded-lg border border-danger/30 bg-danger-soft p-3.5 text-xs">
        <p className="font-semibold text-danger">{VIDEOS_MESSAGES.deleteNoteTitle}</p>
        <ul className="mt-1.5 list-disc pl-4 text-text">
          {VIDEOS_MESSAGES.deleteWarnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      </div>
    </ConfirmDialog>
  );
}

/** What YouTube says about the pasted link, or its placeholder while asking. */
function Preview({ preview, isLoading }: { preview?: VideoPreview; isLoading: boolean }) {
  if (!preview) {
    if (!isLoading) return null;
    return <Skeleton className="h-24 w-full" />;
  }
  const facts = [preview.duration, preview.channel].filter(Boolean).join(" · ");
  return (
    <div className="flex gap-3 rounded-lg border border-line-soft bg-panel p-2.5">
      <Image
        src={preview.thumbnailUrl}
        alt=""
        width={136}
        height={76}
        className="h-[76px] w-[136px] shrink-0 rounded-md object-cover"
      />
      <div className="min-w-0">
        <p className="flex items-center gap-1 text-xs font-medium text-success">
          <Icon name="check" className="size-3.5" />
          {VIDEOS_MESSAGES.fetched}
        </p>
        <p className="line-clamp-2 text-[13px] font-medium text-text">{preview.title}</p>
        <p className="text-[11px] text-subtle">{facts}</p>
      </div>
    </div>
  );
}

function VideoFormFields({ state }: { state: ReturnType<typeof useVideoForm> }) {
  const { form, lookup, action } = state;
  const { errors } = form.formState;
  const title = useWatch({ control: form.control, name: "title" });
  return (
    <div className="flex flex-col gap-4 px-6 py-5">
      <FormError message={action.errorMessage} />
      <TextInput
        compact
        required
        type="url"
        label={VIDEOS_MESSAGES.link}
        placeholder={VIDEOS_MESSAGES.linkPlaceholder}
        hint={lookup.isLoading ? VIDEOS_MESSAGES.checking : undefined}
        error={errors.url?.message ?? (lookup.isLoading ? undefined : lookup.error)}
        {...form.register("url")}
      />
      <Preview preview={lookup.preview} isLoading={lookup.isLoading} />
      <TextInput
        compact
        label={VIDEOS_MESSAGES.titleField}
        maxLength={100}
        hint={VIDEOS_MESSAGES.titleHint(title.length)}
        error={errors.title?.message}
        {...form.register("title")}
      />
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-text">{VIDEOS_MESSAGES.show}</p>
          <p className="text-[11px] text-subtle">{VIDEOS_MESSAGES.showHint}</p>
        </div>
        <Controller
          control={form.control}
          name="isVisible"
          render={({ field }) => (
            <Toggle label={VIDEOS_MESSAGES.show} isOn={field.value} onChange={field.onChange} />
          )}
        />
      </div>
    </div>
  );
}

/** Add a video, or edit the given one. */
export function VideoModal({ video, onClose }: { video?: Video; onClose: () => void }) {
  const state = useVideoForm(video, onClose);
  const [isDeleting, setIsDeleting] = useState(false);
  const { isSubmitting } = state.form.formState;
  const idle = video ? VIDEOS_MESSAGES.save : VIDEOS_MESSAGES.create;
  return (
    <Modal
      title={video ? VIDEOS_MESSAGES.editTitle : VIDEOS_MESSAGES.addTitle}
      description={video ? VIDEOS_MESSAGES.editIntro : VIDEOS_MESSAGES.addIntro}
      onClose={onClose}
    >
      <form method="post" noValidate onSubmit={state.submit}>
        <VideoFormFields state={state} />
        <ModalFooter>
          {video && (
            <button
              type="button"
              onClick={() => setIsDeleting(true)}
              className="flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-danger sm:mr-auto"
            >
              <Icon name="trash" className="size-4" />
              {VIDEOS_MESSAGES.deleteVideo}
            </button>
          )}
          <Button variant="secondary" size="medium" onClick={onClose}>
            {VIDEOS_MESSAGES.cancel}
          </Button>
          <Button type="submit" size="medium" disabled={isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting ? VIDEOS_MESSAGES.saving : idle}
          </Button>
        </ModalFooter>
      </form>
      {video && isDeleting && (
        <DeleteVideoDialog video={video} onDeleted={onClose} onClose={() => setIsDeleting(false)} />
      )}
    </Modal>
  );
}

/** The "Add Video" button of the page header. */
export function AddVideoButton() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button size="medium" onClick={() => setIsOpen(true)}>
        <Icon name="plus" />
        {VIDEOS_MESSAGES.add}
      </Button>
      {isOpen && <VideoModal onClose={() => setIsOpen(false)} />}
    </>
  );
}
