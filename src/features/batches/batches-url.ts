import { DEFAULT_PAGE_SIZE, FIRST_PAGE_NUMBER } from "@/constants";
import { BATCHES_PATH } from "@/constants/paths";
import type { BatchListQuery } from "@/constants/schema-batches";
import { listHref } from "@/lib/utils";

const DEFAULTS = { page: FIRST_PAGE_NUMBER, pageSize: DEFAULT_PAGE_SIZE, q: "" };

/** The list URL with some filters changed. Changing a filter goes back to the first page. */
export function batchesHref(query: BatchListQuery, patch: Partial<BatchListQuery> = {}): string {
  return listHref(BATCHES_PATH, { ...query, page: FIRST_PAGE_NUMBER, ...patch }, DEFAULTS);
}
