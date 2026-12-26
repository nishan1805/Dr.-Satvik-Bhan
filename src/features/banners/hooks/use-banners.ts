"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { IMAGE_UPLOAD } from "@/constants";
import { ERROR_CODES, type BannerPlacement } from "@/constants/enum";
import { BANNERS_API } from "@/constants/paths";
import {
  bannerFieldsSchema,
  type Banner,
  type BannerFields,
  type BannerListQuery,
} from "@/constants/schema-banners";
import { apiSendForm } from "@/lib/api-client";
import { useApiAction, useListFilters } from "@/lib/use-list";
import { applyFieldErrors } from "@/lib/utils";
import { VALIDATION_MESSAGES } from "@/messages";
import type { ApiResponse } from "@/types";
import { bannersHref } from "../banners-url";

export function useBannersFilters(query: BannerListQuery) {
  return useListFilters((patch: Partial<BannerListQuery>) => bannersHref(query, patch));
}

/** A request that can be sent again once the admin agrees to pause the previous banner. */
type Send = (replaceActive: boolean) => Promise<ApiResponse<unknown>>;
type Replacing = { message: string; send: Send; onDone?: () => void };

/** Banner changes, including the "replace the active Hero banner?" confirmation. */
export function useBannerAction({ inForm = false } = {}) {
  const action = useApiAction({ inForm });
  const [replacing, setReplacing] = useState<Replacing | null>(null);
  const attempt = async (send: Send, onDone?: () => void, replaceActive = false) => {
    const result = await action.run(() => send(replaceActive));
    const needsConfirming = !result.ok && result.error.code === ERROR_CODES.conflict;
    setReplacing(needsConfirming ? { message: result.message, send, onDone } : null);
    if (result.ok) onDone?.();
    return result;
  };
  return {
    ...action,
    attempt,
    replacing,
    confirmReplace: () => replacing && attempt(replacing.send, replacing.onDone, true),
    cancelReplace: () => setReplacing(null),
  };
}

export type FormValues = {
  name: string;
  placement: BannerPlacement;
  redirectUrl: string;
  startsOn: string;
  endsOn: string;
  isActive: boolean;
};

// The schema turns typed text into what the API takes, so the two types differ.
const resolver = zodResolver(bannerFieldsSchema) as unknown as Resolver<
  FormValues,
  unknown,
  BannerFields
>;

const toValues = (banner?: Banner): FormValues => ({
  name: banner?.name ?? "",
  placement: banner?.placement ?? "HERO",
  redirectUrl: banner?.redirectUrl ?? "",
  startsOn: banner?.startsOn ?? "",
  endsOn: banner?.endsOn ?? "",
  isActive: banner ? banner.isActive && banner.status !== "DRAFT" : true,
});

function imageProblem(file: File): string | undefined {
  const types: readonly string[] = IMAGE_UPLOAD.types;
  if (!types.includes(file.type)) return VALIDATION_MESSAGES.imageType;
  return file.size > IMAGE_UPLOAD.maxBytes ? VALIDATION_MESSAGES.imageSize : undefined;
}

/** A picked, kept or removed image. */
function useImageChoice(savedUrl: string | null) {
  const [file, setFile] = useState<File | null>(null);
  const [isRemoved, setIsRemoved] = useState(false);
  const [error, setError] = useState<string>();
  const onPick = (next: File) => {
    const problem = imageProblem(next);
    setError(problem);
    if (problem) return;
    setFile(next);
    setIsRemoved(false);
  };
  const onRemove = () => {
    setFile(null);
    setIsRemoved(true);
    setError(undefined);
  };
  return { file, isRemoved, error, setError, url: isRemoved ? null : savedUrl, onPick, onRemove };
}
type ImageChoice = ReturnType<typeof useImageChoice>;

type Images = { desktop: ImageChoice; mobile: ImageChoice };

function toFormData(values: BannerFields, images: Images, replaceActive: boolean): FormData {
  const form = new FormData();
  const fields = {
    ...values,
    replaceActive,
    removeDesktopImage: images.desktop.isRemoved,
    removeMobileImage: images.mobile.isRemoved,
  };
  Object.entries(fields).forEach(([name, value]) => form.set(name, String(value ?? "")));
  if (images.desktop.file) form.set("desktopImage", images.desktop.file);
  if (images.mobile.file) form.set("mobileImage", images.mobile.file);
  return form;
}

/** The add / edit drawer's form, its two images and the save. */
export function useBannerForm(banner: Banner | undefined, onClose: () => void) {
  const action = useBannerAction({ inForm: true });
  const form = useForm<FormValues, unknown, BannerFields>({
    resolver,
    defaultValues: toValues(banner),
  });
  const images = {
    desktop: useImageChoice(banner?.desktopUrl ?? null),
    mobile: useImageChoice(banner?.mobileUrl ?? null),
  };
  const submit = form.handleSubmit(async (values) => {
    const path = banner ? BANNERS_API.banner(banner.id) : BANNERS_API.list;
    const send = (replaceActive: boolean) =>
      apiSendForm(banner ? "PATCH" : "POST", path, toFormData(values, images, replaceActive));
    const result = await action.attempt(send, onClose);
    if (result.ok || result.error.code === ERROR_CODES.conflict) return;
    applyFieldErrors(form.setError, result.error.fields);
    images.desktop.setError(result.error.fields?.desktopImage);
    images.mobile.setError(result.error.fields?.mobileImage);
  });
  return { action, form, images, submit };
}
