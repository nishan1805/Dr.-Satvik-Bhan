import {
  courseCountRowSchema,
  dayCountRowSchema,
  type CourseCountRow,
  type DayCount,
} from "@/constants/schema-dashboard";
import { createUntypedAdminClient } from "@/lib/supabase";

function fail(action: string, code: string): never {
  throw new Error(`dashboard ${action} failed: ${code || "no response"}`);
}

/** Leads received per Indian day between two instants; days without any are absent. */
export async function countLeadsPerDay(from: string, to: string): Promise<DayCount[]> {
  const args = { p_from: from, p_to: to };
  const { data, error } = await createUntypedAdminClient().rpc("lead_daily_counts", args);
  if (error) fail("daily count", error.code);
  return (data as unknown[]).map((row) => dayCountRowSchema.parse(row));
}

/** The courses with the most leads since an instant. */
export async function countLeadsPerCourse(from: string, limit: number): Promise<CourseCountRow[]> {
  const args = { p_from: from, p_limit: limit };
  const { data, error } = await createUntypedAdminClient().rpc("lead_course_counts", args);
  if (error) fail("course count", error.code);
  return (data as unknown[]).map((row) => courseCountRowSchema.parse(row));
}
