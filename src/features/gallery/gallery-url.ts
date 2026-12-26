import { DEFAULT_PAGE_SIZE, FIRST_PAGE_NUMBER } from "@/constants";
import { GALLERY_PATH } from "@/constants/paths";
import type { GalleryListQuery } from "@/constants/schema-gallery";
import { listHref } from "@/lib/utils";

const DEFAULTS = { page: FIRST_PAGE_NUMBER, pageSize: DEFAULT_PAGE_SIZE, q: "" };

/** The gallery URL with some filters changed. Changing a filter goes back to the first page. */
export function galleryHref(
  query: GalleryListQuery,
  patch: Partial<GalleryListQuery> = {},
): string {
  return listHref(GALLERY_PATH, { ...query, page: FIRST_PAGE_NUMBER, ...patch }, DEFAULTS);
}
