// The courses list, its row actions and the course dropdown.
import { COURSE_BUCKET, COURSE_LIMITS } from "@/constants";
import {
  COURSE_CATEGORY_LABELS,
  COURSE_LANGUAGE_LABELS,
  COURSE_STATUSES,
  COURSE_STATUS_LABELS,
  STUDENT_TYPE_LABELS,
  type CourseStatus,
} from "@/constants/enum";
import { toLikePattern } from "@/constants/regex";
import type { CourseOption, CourseRow, OptionsQuery } from "@/constants/schema";
import type { CourseListRow } from "@/constants/schema-course-rows";
import type { CourseListQuery, CourseStatusChange } from "@/constants/schema-courses";
import { clampPage, pageRange, toCsv, toModeNames } from "@/lib/utils";
import { COURSE_RESPONSES } from "@/messages";
import * as media from "@/modules/media/media.service";
import { freeSlug, requireCourse } from "./course-editor.service";
import { findMissing, incomplete, isLive, notFound, toModeFees } from "./course-rules";
import * as repository from "./courses.repository";

const toOption = ({ id, name, leads, batches }: CourseRow): CourseOption => ({
  id,
  name,
  leadCount: leads[0]?.count ?? 0,
  batchCount: batches[0]?.count ?? 0,
});

/** Courses for a dropdown: one small page, filtered by what was typed. */
export async function searchCourses({ q, page, pageSize }: OptionsQuery) {
  const range = pageRange(page, pageSize);
  const { rows, total } = await repository.findCourses(toLikePattern(q), range);
  return { items: rows.map(toOption), meta: { page, pageSize, total } };
}

/** One course as a dropdown option, or null. */
export async function findCourse(id: string): Promise<CourseOption | null> {
  const row = await repository.findCourseById(id);
  return row ? toOption(row) : null;
}

/** The modes, prices and duration of a course, or null when it does not exist. */
export async function getCourseTerms(id: string) {
  const row = await repository.findCourseTerms(id);
  return (
    row && {
      id: row.id,
      name: row.name,
      durationLabel: row.duration_label,
      allowInstalments: row.allow_instalments,
      isFeeTba: row.is_fee_tba,
      modes: toModeFees(row.course_modes),
    }
  );
}

export type CourseTerms = NonNullable<Awaited<ReturnType<typeof getCourseTerms>>>;

const toSummary = (row: CourseListRow) => ({
  id: row.id,
  name: row.name,
  category: row.category,
  modes: toModeFees(row.course_modes),
  durationLabel: row.duration_label,
  language: row.language,
  studentType: row.student_type,
  targetYears: row.target_years,
  isFeeTba: row.is_fee_tba,
  batchCount: row.batches[0]?.count ?? 0,
  status: row.status,
  isVisible: row.is_visible,
  thumbnailUrl: row.thumbnail && media.fileUrl(COURSE_BUCKET, row.thumbnail.storage_path),
});

export type CourseSummary = ReturnType<typeof toSummary>;
export type CourseCounts = Record<CourseStatus | "ALL", number>;
export type CoursePage = {
  courses: CourseSummary[];
  counts: CourseCounts;
  total: number;
  page: number;
  pageSize: number;
};

/** One page of the list with the counts for its tabs. */
export async function listCourses(query: CourseListQuery): Promise<CoursePage> {
  const { q, pageSize, ...rest } = query;
  const filters = { ...rest, pattern: toLikePattern(q) };
  const [rows, requested] = await Promise.all([
    repository.countCourses(filters),
    repository.findCourseList(filters, pageRange(query.page, pageSize)),
  ]);
  const counts = { ALL: 0 } as CourseCounts;
  COURSE_STATUSES.forEach((status) => (counts[status] = 0));
  for (const row of rows) {
    counts[row.status] = row.total;
    counts.ALL += row.total;
  }
  const total = query.status ? counts[query.status] : counts.ALL;
  const page = clampPage(query.page, total, pageSize);
  const isRequested = page === query.page || !total;
  const shown = isRequested
    ? requested
    : await repository.findCourseList(filters, pageRange(page, pageSize));
  return { courses: shown.map(toSummary), counts, total, page, pageSize };
}

function statusMessage({ status, isVisible }: CourseStatusChange): string {
  if (status) return COURSE_RESPONSES[status.toLowerCase() as Lowercase<CourseStatus>];
  if (isVisible !== undefined) return COURSE_RESPONSES.visibility(isVisible);
  return COURSE_RESPONSES.saved;
}

/** Status, Visible and homepage changes. Returns the message to show. */
export async function changeCourseStatus(
  id: string,
  change: CourseStatusChange,
  adminId: string,
  now = new Date(),
): Promise<string> {
  const columns: Record<string, unknown> = {
    status: change.status,
    is_visible: change.isVisible,
    is_featured_home: change.isFeaturedHome,
    updated_by: adminId,
  };
  if (isLive(change.status)) {
    const row = await requireCourse(id);
    const missing = findMissing(row);
    if (missing.length) throw incomplete(missing);
    if (change.status === "PUBLISHED") columns.published_at = row.published_at ?? now.toISOString();
  }
  const sent = Object.fromEntries(
    Object.entries(columns).filter(([, value]) => value !== undefined),
  );
  if (!(await repository.updateCourse(id, sent))) throw notFound();
  return statusMessage(change);
}

/** A draft copy with the same content and files. */
export async function duplicateCourse(id: string, adminId: string): Promise<void> {
  const row = await requireCourse(id);
  const name = `Copy of ${row.name}`.slice(0, COURSE_LIMITS.name);
  const slug = await freeSlug(name);
  if (!(await repository.duplicateCourse({ id, adminId, name, slug }))) throw notFound();
}

/** Deletes courses and the files only they used. */
export async function removeCourses(ids: string[]): Promise<number> {
  const { removed, removedPaths } = await repository.deleteCourses(ids);
  if (!removed) throw notFound();
  await media.removeStoredFiles(COURSE_BUCKET, removedPaths);
  return removed;
}

const CSV_HEADINGS = [
  "Name",
  "Category",
  "Mode",
  "Target years",
  "Duration",
  "Language",
  "Student type",
  "Fee (INR)",
  "Status",
  "Visible",
];

const toCsvRow = (row: CourseListRow) => [
  row.name,
  row.category ? COURSE_CATEGORY_LABELS[row.category] : "",
  toModeNames(toModeFees(row.course_modes)),
  row.target_years.join(", "),
  row.duration_label ?? "",
  row.language ? COURSE_LANGUAGE_LABELS[row.language] : "",
  row.student_type ? STUDENT_TYPE_LABELS[row.student_type] : "",
  row.is_fee_tba
    ? "TBA"
    : toModeFees(row.course_modes)
        .map(({ feeInr }) => feeInr ?? "-")
        .join(" / "),
  COURSE_STATUS_LABELS[row.status],
  row.is_visible ? "Yes" : "No",
];

export async function exportCourses(ids: string[]): Promise<string> {
  const rows = await repository.findCoursesByIds(ids);
  return toCsv(CSV_HEADINGS, rows.map(toCsvRow));
}
