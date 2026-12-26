import { DEFAULT_PAGE_SIZE, FIRST_PAGE_NUMBER } from "@/constants";
import { VIDEOS_PATH } from "@/constants/paths";
import type { VideoListQuery } from "@/constants/schema-videos";
import { listHref } from "@/lib/utils";

const DEFAULTS = { page: FIRST_PAGE_NUMBER, pageSize: DEFAULT_PAGE_SIZE, q: "" };

/** The library URL with some filters changed. Changing a filter goes back to the first page. */
export function videosHref(query: VideoListQuery, patch: Partial<VideoListQuery> = {}): string {
  return listHref(VIDEOS_PATH, { ...query, page: FIRST_PAGE_NUMBER, ...patch }, DEFAULTS);
}
