import { createUntypedAdminClient } from "@/lib/supabase";
import { courseRowSchema, type CourseRow } from "@/constants/schema";

const COLUMNS = "id, name, leads(count)";

/** One page of courses whose name matches, with the total number of matches. */
export async function findCourses(
  pattern: string | null,
  range: { from: number; to: number },
): Promise<{ rows: CourseRow[]; total: number }> {
  let query = createUntypedAdminClient().from("courses").select(COLUMNS, { count: "exact" });
  if (pattern) query = query.ilike("name", pattern);
  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    // Courses added together share a time, so the name keeps them in a readable order.
    .order("name")
    .order("id")
    .range(range.from, range.to);
  if (error) throw new Error(`courses read failed: ${error.code}`);
  return { rows: data.map((row) => courseRowSchema.parse(row)), total: count ?? 0 };
}

/** The course, or null when there is none with that id. */
export async function findCourseById(id: string): Promise<CourseRow | null> {
  const { data, error } = await createUntypedAdminClient()
    .from("courses")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`courses read failed: ${error.code}`);
  return data ? courseRowSchema.parse(data) : null;
}
