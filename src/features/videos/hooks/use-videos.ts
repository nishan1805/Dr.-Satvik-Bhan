"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { QUERY_KEYS, SEARCH_DEBOUNCE_MS } from "@/constants";
import { VIDEOS_API } from "@/constants/paths";
import { parseYouTubeId } from "@/constants/regex";
import {
  videoFieldsSchema,
  type Video,
  type VideoFields,
  type VideoListQuery,
  type VideoPreview,
} from "@/constants/schema-videos";
import { apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { useApiAction, useDebouncedValue, useListFilters } from "@/lib/use-list";
import { applyFieldErrors } from "@/lib/utils";
import { VALIDATION_MESSAGES } from "@/messages";
import { videosHref } from "../videos-url";

const VIDEO_KEYS = [QUERY_KEYS.videoLookup];

export function useVideosFilters(query: VideoListQuery) {
  return useListFilters((patch: Partial<VideoListQuery>) => videosHref(query, patch));
}

export function useVideoAction({ inForm = false } = {}) {
  return useApiAction({ inForm, queryKeys: VIDEO_KEYS });
}

/** Asks about the typed link once typing pauses, as soon as it looks like a video link. */
function useVideoLookup(url: string, videoId?: string) {
  const settled = useDebouncedValue(url.trim(), SEARCH_DEBOUNCE_MS);
  const isLink = parseYouTubeId(settled) !== null;
  const params = new URLSearchParams({ url: settled, ...(videoId && { videoId }) });
  const { data, isFetching } = useQuery({
    queryKey: [QUERY_KEYS.videoLookup, settled, videoId ?? ""],
    queryFn: () => apiGet<VideoPreview>(`${VIDEOS_API.lookup}?${params}`),
    enabled: isLink,
  });
  const badLink = settled && !isLink ? VALIDATION_MESSAGES.videoLink : undefined;
  return {
    preview: isLink && data?.ok ? data.data : undefined,
    error: isLink && data && !data.ok ? data.message : badLink,
    isLoading: isFetching || settled !== url.trim(),
  };
}

const toValues = (video?: Video): VideoFields => ({
  url: video?.url ?? "",
  title: video?.title ?? "",
  isVisible: video?.isVisible ?? true,
});

/** The add / edit popup's form, the link preview and the save. */
export function useVideoForm(video: Video | undefined, onClose: () => void) {
  const action = useVideoAction({ inForm: true });
  const form = useForm<VideoFields>({
    resolver: zodResolver(videoFieldsSchema),
    defaultValues: toValues(video),
  });
  const url = useWatch({ control: form.control, name: "url" });
  const lookup = useVideoLookup(url, video?.id);
  const { preview } = lookup;
  // Fill the title from YouTube until the admin writes their own.
  useEffect(() => {
    if (!preview || form.getFieldState("title").isDirty) return;
    const isSameVideo = preview.youtubeId === video?.youtubeId;
    form.setValue("title", isSameVideo ? video.title : preview.title);
  }, [preview, video, form]);
  const submit = form.handleSubmit(async (values) => {
    const result = await action.run(() =>
      video ? apiPatch(VIDEOS_API.video(video.id), values) : apiPost(VIDEOS_API.list, values),
    );
    if (result.ok) onClose();
    else applyFieldErrors(form.setError, result.error.fields);
  });
  return { action, form, lookup, submit };
}
