import { DEFAULT_PAGE_SIZE, FIRST_PAGE_NUMBER } from "@/constants";
import { COURSES_PATH } from "@/constants/paths";
import type { CourseListQuery } from "@/constants/schema-courses";
import { listHref } from "@/lib/utils";

const DEFAULTS = { page: FIRST_PAGE_NUMBER, pageSize: DEFAULT_PAGE_SIZE, q: "" };

/** The list URL with some filters changed. Changing a filter goes back to the first page. */
export function coursesHref(query: CourseListQuery, patch: Partial<CourseListQuery> = {}): string {
  return listHref(COURSES_PATH, { ...query, page: FIRST_PAGE_NUMBER, ...patch }, DEFAULTS);
}
