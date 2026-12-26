// Video schemas. Kept apart from schema.ts, which is at the file size limit.
import { z } from "zod";
import { VIDEO_LIMITS } from "@/constants";
import { parseYouTubeId } from "@/constants/regex";
import { listQueryShape } from "@/constants/schema";
import { VALIDATION_MESSAGES } from "@/messages";

const link = z
  .string()
  .trim()
  .max(VIDEO_LIMITS.url, VALIDATION_MESSAGES.videoLink)
  .refine((value) => parseYouTubeId(value) !== null, VALIDATION_MESSAGES.videoLink);

/** Add and edit popup, and the request that creates a video. */
export const videoFieldsSchema = z.object({
  url: link,
  title: z
    .string()
    .trim()
    .min(1, VALIDATION_MESSAGES.videoTitle)
    .max(VIDEO_LIMITS.title, VALIDATION_MESSAGES.videoTitle),
  isVisible: z.boolean(),
});
export type VideoFields = z.infer<typeof videoFieldsSchema>;

/** An edit sends only what changed, such as the ON switch alone. */
export const videoPatchSchema = videoFieldsSchema.partial();
export type VideoPatch = z.infer<typeof videoPatchSchema>;

/** Query of the "check this link" request; `videoId` is the video being edited. */
export const videoLookupSchema = z.object({ url: link, videoId: z.uuid().optional() });
export const videoListQuerySchema = z.object(listQueryShape);
export type VideoListQuery = z.infer<typeof videoListQuerySchema>;

export const videoRowSchema = z.object({
  id: z.uuid(),
  youtube_video_id: z.string(),
  youtube_url: z.string(),
  title: z.string(),
  is_visible: z.boolean(),
  created_at: z.string(),
});
export type VideoRow = z.infer<typeof videoRowSchema>;

/** The parts of YouTube's answers that are used. */
export const youtubeListSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      snippet: z.object({ title: z.string(), channelTitle: z.string() }),
      contentDetails: z.object({ duration: z.string().optional() }),
    }),
  ),
});
export const youtubeEmbedSchema = z.object({ title: z.string(), author_name: z.string() });

/** What YouTube says about a video. Shown, never saved. */
export type VideoDetails = { title: string; channel: string; duration: string | null };
export type VideoPreview = VideoDetails & { youtubeId: string; thumbnailUrl: string };

/** A saved video as the screens see it. */
export type Video = {
  id: string;
  youtubeId: string;
  url: string;
  title: string;
  isVisible: boolean;
  addedAt: string;
  thumbnailUrl: string;
  /** Null when YouTube could not be asked, or no longer has the video. */
  details: VideoDetails | null;
};
