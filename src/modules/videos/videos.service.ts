import { VIDEO_LIMITS, YOUTUBE_THUMBNAIL_URL } from "@/constants";
import { ERROR_CODES, HTTP_STATUS } from "@/constants/enum";
import { formatDuration, parseYouTubeId, toLikePattern } from "@/constants/regex";
import type {
  Video,
  VideoDetails,
  VideoFields,
  VideoListQuery,
  VideoPatch,
  VideoPreview,
  VideoRow,
} from "@/constants/schema-videos";
import { readServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { clampPage, pageRange } from "@/lib/utils";
import { VALIDATION_MESSAGES, VIDEO_RESPONSES } from "@/messages";
import * as repository from "./videos.repository";

export type VideoPage = { videos: Video[]; total: number; page: number; pageSize: number };

const missing = () =>
  new AppError(ERROR_CODES.notFound, VIDEO_RESPONSES.notFound, HTTP_STATUS.notFound);

function linkError(message: string): AppError {
  const fields = { url: message };
  return new AppError(ERROR_CODES.validation, message, HTTP_STATUS.badRequest, fields);
}

const thumbnailUrl = (youtubeId: string) => `${YOUTUBE_THUMBNAIL_URL}/${youtubeId}/mqdefault.jpg`;

/** Details by YouTube id, from the Data API. */
async function readDetails(ids: string[], apiKey: string): Promise<Map<string, VideoDetails>> {
  const items = await repository.fetchVideoDetails(ids, apiKey);
  return new Map(
    items.map((item) => {
      const duration = formatDuration(item.contentDetails.duration ?? "");
      const { title, channelTitle: channel } = item.snippet;
      return [item.id, { title, channel, duration }];
    }),
  );
}

/** Details for the cards. A video list must still open when YouTube cannot be asked. */
async function findDetails(ids: string[]): Promise<Map<string, VideoDetails>> {
  const apiKey = readServerEnv().YOUTUBE_API_KEY;
  if (!apiKey || !ids.length) return new Map();
  return readDetails(ids, apiKey).catch((error: Error) => {
    console.error(`${error.name}: ${error.message}`);
    return new Map<string, VideoDetails>();
  });
}

/** One video's details when adding or editing; without a key the length is unknown. */
async function describe(youtubeId: string): Promise<VideoDetails> {
  const apiKey = readServerEnv().YOUTUBE_API_KEY;
  let details: VideoDetails | null | undefined;
  try {
    if (apiKey) details = (await readDetails([youtubeId], apiKey)).get(youtubeId);
    else {
      const embed = await repository.fetchVideoEmbed(youtubeId);
      details = embed && { title: embed.title, channel: embed.author_name, duration: null };
    }
  } catch (error) {
    console.error(error instanceof Error ? `${error.name}: ${error.message}` : "YouTube error");
    const message = VIDEO_RESPONSES.unreachable;
    throw new AppError(ERROR_CODES.unavailable, message, HTTP_STATUS.unavailable);
  }
  if (!details) throw linkError(VIDEO_RESPONSES.notOnYouTube);
  return details;
}

function toVideo(row: VideoRow, details: Map<string, VideoDetails>): Video {
  return {
    id: row.id,
    youtubeId: row.youtube_video_id,
    url: row.youtube_url,
    title: row.title,
    isVisible: row.is_visible,
    addedAt: row.created_at,
    thumbnailUrl: thumbnailUrl(row.youtube_video_id),
    details: details.get(row.youtube_video_id) ?? null,
  };
}

/** One page of the library, with what YouTube says about each video. */
export async function listVideos(query: VideoListQuery): Promise<VideoPage> {
  const pattern = toLikePattern(query.q);
  const { pageSize } = query;
  const [total, requested] = await Promise.all([
    repository.countVideos(pattern),
    repository.findVideos(pattern, pageRange(query.page, pageSize)),
  ]);
  const page = clampPage(query.page, total, pageSize);
  const isRequested = page === query.page || !total;
  const rows = isRequested
    ? requested
    : await repository.findVideos(pattern, pageRange(page, pageSize));
  const details = await findDetails(rows.map((row) => row.youtube_video_id));
  return { videos: rows.map((row) => toVideo(row, details)), total, page, pageSize };
}

/** The YouTube id of a link that may be used by this video (`id`, or a new one). */
async function freeYouTubeId(url: string, id?: string): Promise<string> {
  const youtubeId = parseYouTubeId(url);
  if (!youtubeId) throw linkError(VALIDATION_MESSAGES.videoLink);
  const taken = await repository.findVideo("youtube_video_id", youtubeId);
  if (taken && taken.id !== id) throw linkError(VIDEO_RESPONSES.alreadyAdded);
  return youtubeId;
}

/** Checks a pasted link and returns what the popup shows about it. */
export async function lookupVideo(url: string, id?: string): Promise<VideoPreview> {
  const youtubeId = await freeYouTubeId(url, id);
  const details = await describe(youtubeId);
  const title = details.title.slice(0, VIDEO_LIMITS.title);
  return { ...details, title, youtubeId, thumbnailUrl: thumbnailUrl(youtubeId) };
}

export async function createVideo(input: VideoFields, adminId: string): Promise<void> {
  const { youtubeId } = await lookupVideo(input.url);
  const result = await repository.insertVideo({
    youtube_video_id: youtubeId,
    youtube_url: input.url,
    title: input.title,
    is_visible: input.isVisible,
    created_by: adminId,
  });
  if (result === "duplicate") throw linkError(VIDEO_RESPONSES.alreadyAdded);
}

/** A link is checked with YouTube only when it points to another video. */
async function linkColumns(id: string, url: string) {
  const current = await repository.findVideo("id", id);
  if (!current) throw missing();
  if (parseYouTubeId(url) === current.youtube_video_id) return { youtube_url: url };
  const { youtubeId } = await lookupVideo(url, id);
  return { youtube_url: url, youtube_video_id: youtubeId };
}

/** Saves what was sent: the whole popup, or only the ON switch. */
export async function updateVideo(id: string, patch: VideoPatch): Promise<void> {
  const link = patch.url ? await linkColumns(id, patch.url) : {};
  const columns = { ...link, title: patch.title, is_visible: patch.isVisible };
  const result = await repository.updateVideo(id, columns);
  if (result === "duplicate") throw linkError(VIDEO_RESPONSES.alreadyAdded);
  if (result === "missing") throw missing();
}

export async function removeVideo(id: string): Promise<void> {
  if (!(await repository.deleteVideo(id))) throw missing();
}
