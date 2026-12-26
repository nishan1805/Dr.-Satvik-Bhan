import { DEFAULT_PAGE_SIZE, FIRST_PAGE_NUMBER } from "@/constants";
import { BANNERS_PATH } from "@/constants/paths";
import type { BannerListQuery } from "@/constants/schema-banners";
import { listHref } from "@/lib/utils";

const DEFAULTS = { page: FIRST_PAGE_NUMBER, pageSize: DEFAULT_PAGE_SIZE, q: "" };

/** The list URL with some filters changed. Changing a filter goes back to the first page. */
export function bannersHref(query: BannerListQuery, patch: Partial<BannerListQuery> = {}): string {
  return listHref(BANNERS_PATH, { ...query, page: FIRST_PAGE_NUMBER, ...patch }, DEFAULTS);
}
