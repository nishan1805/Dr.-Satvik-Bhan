import { FILTER_QUOTED_SPECIAL } from "@/constants/regex";
import { courseRowSchema, type CourseRow } from "@/constants/schema";
import { courseTermsRowSchema, type CourseTermsRow } from "@/constants/schema-batches";
import {
  courseCountRowSchema,
  courseDetailRowSchema,
  courseListRowSchema,
  deletedCoursesSchema,
  type CourseCountRow,
  type CourseDetailRow,
  type CourseListRow,
  type CourseModeRow,
} from "@/constants/schema-course-rows";
import type { CourseListQuery } from "@/constants/schema-courses";
import { createUntypedAdminClient } from "@/lib/supabase";

const OPTION_COLUMNS = "id, name, leads(count), batches(count)";
const TERMS_COLUMNS =
  "id, name, duration_label, allow_instalments, is_fee_tba, " +
  "course_modes(mode, fee_inr, original_fee_inr)";

const LIST_COLUMNS =
  "id, name, category, duration_label, language, student_type, target_years, " +
  "is_fee_tba, status, is_visible, batches(count), " +
  "course_modes(mode, fee_inr, original_fee_inr), " +
  "thumbnail:media_assets!courses_thumbnail_asset_id_fkey(id, storage_path, file_name, size_bytes)";

const DETAIL_COLUMNS =
  `${LIST_COLUMNS}, slug, short_description, long_description, ` +
  "allow_instalments, upclass_checkout_url, page_title, is_featured_home, published_at, " +
  "updated_at, " +
  "brochure:media_assets!courses_brochure_asset_id_fkey(id, storage_path, file_name, size_bytes), " +
  "syllabus_modules(id, title, topics, lecture_count, estimated_duration), " +
  "preview_lectures(id, title, video_url, duration_seconds, topic_tag), " +
  "course_features(features(id, title, short_note, is_reusable)), " +
  "course_faqs(faqs(id, question, answer, is_reusable))";

/** Postgres: a value that must be unique is already there. */
const UNIQUE_VIOLATION = "23505";

export type CourseFilters = Pick<
  CourseListQuery,
  "status" | "category" | "mode" | "year" | "language" | "student"
> & { pattern: string | null };

const table = () => createUntypedAdminClient().from("courses");

function fail(action: string, code: string): never {
  throw new Error(`courses ${action} failed: ${code || "no response"}`);
}

/** One page of courses whose name matches, with the total number of matches. */
export async function findCourses(
  pattern: string | null,
  range: { from: number; to: number },
): Promise<{ rows: CourseRow[]; total: number }> {
  let query = table().select(OPTION_COLUMNS, { count: "exact" });
  if (pattern) query = query.ilike("name", pattern);
  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    // Courses added together share a time, so the name keeps them in a readable order.
    .order("name")
    .order("id")
    .range(range.from, range.to);
  if (error) fail("read", error.code);
  return { rows: data.map((row) => courseRowSchema.parse(row)), total: count ?? 0 };
}

/** The course, or null when there is none with that id. */
export async function findCourseById(id: string): Promise<CourseRow | null> {
  const { data, error } = await table().select(OPTION_COLUMNS).eq("id", id).maybeSingle();
  if (error) fail("read", error.code);
  return data ? courseRowSchema.parse(data) : null;
}

/** What a batch takes from its course, or null when there is none with that id. */
export async function findCourseTerms(id: string): Promise<CourseTermsRow | null> {
  const { data, error } = await table().select(TERMS_COLUMNS).eq("id", id).maybeSingle();
  if (error) fail("read", error.code);
  return data ? courseTermsRowSchema.parse(data) : null;
}

/** One page of the courses list, newest first. */
export async function findCourseList(
  filters: CourseFilters,
  range: { from: number; to: number },
): Promise<CourseListRow[]> {
  // The second, inner copy keeps only courses with the mode; the first still lists them all.
  const columns = filters.mode ? `${LIST_COLUMNS}, picked:course_modes!inner(mode)` : LIST_COLUMNS;
  let query = table().select(columns);
  if (filters.pattern) {
    const value = `"${filters.pattern.replace(FILTER_QUOTED_SPECIAL, "\\$&")}"`;
    query = query.or(`name.ilike.${value}`);
  }
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.category) query = query.eq("category", filters.category);
  if (filters.mode) query = query.eq("picked.mode", filters.mode);
  if (filters.year) query = query.contains("target_years", [filters.year]);
  if (filters.language) query = query.eq("language", filters.language);
  if (filters.student) query = query.eq("student_type", filters.student);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("name")
    .order("id")
    .range(range.from, range.to);
  if (error) fail("read", error.code);
  return (data as unknown[]).map((row) => courseListRowSchema.parse(row));
}

/** How many courses match the filters, by status. */
export async function countCourses(filters: CourseFilters): Promise<CourseCountRow[]> {
  const { data, error } = await createUntypedAdminClient().rpc("course_counts", {
    p_pattern: filters.pattern,
    p_category: filters.category ?? null,
    p_mode: filters.mode ?? null,
    p_year: filters.year ?? null,
    p_language: filters.language ?? null,
    p_student: filters.student ?? null,
  });
  if (error) fail("count", error.code);
  return (data as unknown[]).map((row) => courseCountRowSchema.parse(row));
}

/** The courses with these ids, newest first. */
export async function findCoursesByIds(ids: string[]): Promise<CourseListRow[]> {
  const { data, error } = await table()
    .select(LIST_COLUMNS)
    .in("id", ids)
    .order("created_at", { ascending: false })
    .order("name");
  if (error) fail("read", error.code);
  return (data as unknown[]).map((row) => courseListRowSchema.parse(row));
}

/** A course with everything on its page, items newest first; null when there is none. */
export async function findCourseDetail(id: string): Promise<CourseDetailRow | null> {
  const { data, error } = await table()
    .select(DETAIL_COLUMNS)
    .eq("id", id)
    .order("created_at", { referencedTable: "syllabus_modules", ascending: false })
    .order("created_at", { referencedTable: "preview_lectures", ascending: false })
    .maybeSingle();
  if (error) fail("read", error.code);
  return data ? courseDetailRowSchema.parse(data) : null;
}

/** The slugs already used that start like this one. */
export async function findSlugs(prefix: string): Promise<string[]> {
  const { data, error } = await table().select("slug").like("slug", `${prefix}%`);
  if (error) fail("read", error.code);
  return data.map((row) => String(row.slug));
}

/** Adds a course and returns its id; "taken" when the slug is in use. */
export async function insertCourse(columns: Record<string, unknown>): Promise<string | "taken"> {
  const { data, error } = await table().insert(columns).select("id").single();
  if (error?.code === UNIQUE_VIOLATION) return "taken";
  if (error) fail("insert", error.code);
  return String(data.id);
}

/** Changes a course. False when it does not exist; "taken" when the slug is in use. */
export async function updateCourse(
  id: string,
  columns: Record<string, unknown>,
): Promise<boolean | "taken"> {
  const { data, error } = await table().update(columns).eq("id", id).select("id");
  if (error?.code === UNIQUE_VIOLATION) return "taken";
  if (error) fail("update", error.code);
  return data.length > 0;
}

/** Replaces a course's modes and prices. */
export async function setCourseModes(id: string, modes: CourseModeRow[]): Promise<void> {
  const { error } = await createUntypedAdminClient().rpc("set_course_modes", {
    p_course_id: id,
    p_modes: modes,
  });
  if (error) fail("modes update", error.code);
}

/** Copies a course and its content as a draft; null when it does not exist. */
export async function duplicateCourse(copy: {
  id: string;
  adminId: string;
  name: string;
  slug: string;
}): Promise<string | null> {
  const { data, error } = await createUntypedAdminClient().rpc("duplicate_course", {
    p_id: copy.id,
    p_admin_id: copy.adminId,
    p_name: copy.name,
    p_slug: copy.slug,
  });
  if (error) fail("copy", error.code);
  return data as string | null;
}

/** Deletes courses; returns how many and which files nothing uses now. */
export async function deleteCourses(
  ids: string[],
): Promise<{ removed: number; removedPaths: string[] }> {
  const { data, error } = await createUntypedAdminClient().rpc("delete_courses", { p_ids: ids });
  if (error) fail("delete", error.code);
  const { removed, removed_paths: removedPaths } = deletedCoursesSchema.parse(data);
  return { removed, removedPaths };
}
