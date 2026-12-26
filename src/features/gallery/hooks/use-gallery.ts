"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { GALLERY_LIMITS, GALLERY_UPLOAD } from "@/constants";
import { ERROR_CODES } from "@/constants/enum";
import { GALLERY_API } from "@/constants/paths";
import {
  photoFieldsSchema,
  uploadFormSchema,
  type GalleryListQuery,
  type GalleryPhoto,
  type PhotoFields,
  type UploadForm,
  type UploadTarget,
} from "@/constants/schema-gallery";
import { apiPatch, apiPost, apiUploadFile } from "@/lib/api-client";
import { useApiAction, useListFilters } from "@/lib/use-list";
import { applyFieldErrors } from "@/lib/utils";
import { GALLERY_MESSAGES, VALIDATION_MESSAGES } from "@/messages";
import type { ApiResponse } from "@/types";
import { galleryHref } from "../gallery-url";

export function useGalleryFilters(query: GalleryListQuery) {
  return useListFilters((patch: Partial<GalleryListQuery>) => galleryHref(query, patch));
}

/** Asks for upload addresses, sends the files to storage, then records them. */
async function uploadPhotos({ photos, isVisible }: UploadForm): Promise<ApiResponse<unknown>> {
  const files = photos.map(({ file }) => ({ type: file.type, size: file.size }));
  const targets = await apiPost<UploadTarget[]>(GALLERY_API.uploadUrls, { files });
  if (!targets.ok) return targets;
  const sent = await Promise.all(
    targets.data.map((target, index) => apiUploadFile(target.url, photos[index].file)),
  );
  if (!sent.every(Boolean)) {
    const error = { code: ERROR_CODES.network };
    return { ok: false, message: GALLERY_MESSAGES.uploadFailed, error };
  }
  const saved = targets.data.map(({ path }, index) => {
    const { file, title, altText } = photos[index];
    return { path, fileName: file.name.slice(-GALLERY_LIMITS.fileName), title, altText };
  });
  return apiPost(GALLERY_API.photos, { isVisible, photos: saved });
}

/** Why a picked file cannot be uploaded, if it cannot. */
function fileProblem(file: File): string | undefined {
  const types: readonly string[] = GALLERY_UPLOAD.types;
  if (!types.includes(file.type)) return VALIDATION_MESSAGES.photoType;
  return file.size > GALLERY_UPLOAD.maxBytes ? VALIDATION_MESSAGES.photoSize : undefined;
}

/** The upload popup: the queue of picked files and sending them. */
export function useUploadForm(onDone: () => void) {
  const action = useApiAction({ inForm: true });
  const [rejected, setRejected] = useState<{ name: string; reason: string }[]>([]);
  const form = useForm<UploadForm>({
    resolver: zodResolver(uploadFormSchema),
    defaultValues: { isVisible: true, photos: [] },
  });
  const queue = useFieldArray({ control: form.control, name: "photos" });
  const addFiles = (files: File[]) => {
    const good = files.filter((file) => !fileProblem(file));
    const room = GALLERY_UPLOAD.maxFiles - queue.fields.length;
    const extra = good
      .slice(room)
      .map((file) => ({ name: file.name, reason: VALIDATION_MESSAGES.photoCount }));
    const bad = files.flatMap((file) => {
      const reason = fileProblem(file);
      return reason ? [{ name: file.name, reason }] : [];
    });
    setRejected([...bad, ...extra]);
    queue.append(good.slice(0, room).map((file) => ({ file, title: "", altText: "" })));
  };
  const submit = form.handleSubmit(async (values) => {
    const result = await action.run(() => uploadPhotos(values));
    if (result.ok) onDone();
  });
  return { action, form, queue, rejected, addFiles, submit };
}

/** The edit popup's form. */
export function usePhotoForm(photo: GalleryPhoto, onDone: () => void) {
  const action = useApiAction({ inForm: true });
  const form = useForm<PhotoFields>({
    resolver: zodResolver(photoFieldsSchema),
    defaultValues: { title: photo.title, altText: photo.altText, isVisible: photo.isVisible },
  });
  const submit = form.handleSubmit(async (values) => {
    const result = await action.run(() => apiPatch(GALLERY_API.photo(photo.id), values));
    if (result.ok) onDone();
    else applyFieldErrors(form.setError, result.error.fields);
  });
  return { action, form, submit };
}
