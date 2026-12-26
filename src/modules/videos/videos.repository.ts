import { YOUTUBE_API_URL, YOUTUBE_CACHE_SECONDS, YOUTUBE_OEMBED_URL } from "@/constants";
import { FILTER_QUOTED_SPECIAL } from "@/constants/regex";
import {
  videoRowSchema,
  youtubeEmbedSchema,
  youtubeListSchema,
  type VideoRow,
} from "@/constants/schema-videos";
import { createUntypedAdminClient } from "@/lib/supabase";

const COLUMNS = "id, youtube_video_id, youtube_url, title, is_visible, created_at";

/** Postgres: the video id is already in the table. */
const UNIQUE_VIOLATION = "23505";
// oEmbed answers these for a wrong, private or removed video.
const EMBED_MISSING = [400, 401, 403, 404];

export type VideoColumns = {
  youtube_video_id: string;
  youtube_url: string;
  title: string;
  is_visible: boolean;
};

const table = () => createUntypedAdminClient().from("youtube_videos");

function fail(action: string, code: string | number): never {
  throw new Error(`videos ${action} failed: ${code || "no response"}`);
}

const titleFilter = (pattern: string) => `"${pattern.replace(FILTER_QUOTED_SPECIAL, "\\$&")}"`;

/** One page of videos, newest first. */
export async function findVideos(
  pattern: string | null,
  range: { from: number; to: number },
): Promise<VideoRow[]> {
  let query = table().select(COLUMNS);
  if (pattern) query = query.or(`title.ilike.${titleFilter(pattern)}`);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(range.from, range.to);
  if (error) fail("read", error.code);
  return data.map((row) => videoRowSchema.parse(row));
}

/** How many videos match the search. */
export async function countVideos(pattern: string | null): Promise<number> {
  let query = table().select("id", { count: "exact", head: true });
  if (pattern) query = query.or(`title.ilike.${titleFilter(pattern)}`);
  const { count, error } = await query;
  if (error) fail("count", error.code);
  return count ?? 0;
}

/** The video with this id or YouTube id, or null. */
export async function findVideo(
  column: "id" | "youtube_video_id",
  value: string,
): Promise<VideoRow | null> {
  const { data, error } = await table().select(COLUMNS).eq(column, value).maybeSingle();
  if (error) fail("read", error.code);
  return data ? videoRowSchema.parse(data) : null;
}

/** "duplicate" when that YouTube video is already there. */
export async function insertVideo(
  columns: VideoColumns & { created_by: string },
): Promise<"saved" | "duplicate"> {
  const { error } = await table().insert(columns);
  if (error?.code === UNIQUE_VIOLATION) return "duplicate";
  if (error) fail("insert", error.code);
  return "saved";
}

/** Changes a video; "missing" when it does not exist. */
export async function updateVideo(
  id: string,
  columns: Partial<VideoColumns>,
): Promise<"saved" | "duplicate" | "missing"> {
  const { data, error } = await table().update(columns).eq("id", id).select("id");
  if (error?.code === UNIQUE_VIOLATION) return "duplicate";
  if (error) fail("update", error.code);
  return data.length ? "saved" : "missing";
}

/** False when it did not exist. */
export async function deleteVideo(id: string): Promise<boolean> {
  const { data, error } = await table().delete().eq("id", id).select("id");
  if (error) fail("delete", error.code);
  return data.length > 0;
}

/** Details of up to 50 videos in one call to the YouTube Data API. */
export async function fetchVideoDetails(youtubeIds: string[], apiKey: string) {
  const query = new URLSearchParams({ part: "snippet,contentDetails", id: youtubeIds.join(",") });
  // The key goes in a header, so it never shows up in an address or a log.
  const response = await fetch(`${YOUTUBE_API_URL}?${query}`, {
    headers: { "x-goog-api-key": apiKey },
    next: { revalidate: YOUTUBE_CACHE_SECONDS },
  });
  if (!response.ok) fail("YouTube read", response.status);
  return youtubeListSchema.parse(await response.json()).items;
}

/** Title and channel of one video, without an API key; null when there is no such video. */
export async function fetchVideoEmbed(youtubeId: string) {
  const video = `https://www.youtube.com/watch?v=${youtubeId}`;
  const query = new URLSearchParams({ format: "json", url: video });
  const response = await fetch(`${YOUTUBE_OEMBED_URL}?${query}`, {
    next: { revalidate: YOUTUBE_CACHE_SECONDS },
  });
  if (EMBED_MISSING.includes(response.status)) return null;
  if (!response.ok) fail("YouTube read", response.status);
  return youtubeEmbedSchema.parse(await response.json());
}
