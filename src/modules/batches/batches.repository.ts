import { FILTER_QUOTED_SPECIAL } from "@/constants/regex";
import {
  batchCountRowSchema,
  batchRowSchema,
  type BatchCountRow,
  type BatchListQuery,
  type BatchRow,
} from "@/constants/schema-batches";
import { createUntypedAdminClient } from "@/lib/supabase";

const COLUMNS =
  "id, course_id, course_name, name, start_date, class_days, class_start_time, " +
  "class_end_time, mode, fee_inr, original_fee_inr, venue, live_class_access, status, " +
  "is_visible, show_on_upcoming";

export type BatchFilters = Pick<BatchListQuery, "status" | "courseId" | "mode" | "month"> & {
  pattern: string | null;
};

const table = () => createUntypedAdminClient().from("batches");
// The table with each course's name and the start month beside it.
const view = () => createUntypedAdminClient().from("batch_list");

function fail(action: string, code: string): never {
  throw new Error(`batches ${action} failed: ${code || "no response"}`);
}

/** One page of the batches list, newest first. */
export async function findBatches(
  filters: BatchFilters,
  range: { from: number; to: number },
): Promise<BatchRow[]> {
  let query = view().select(COLUMNS);
  if (filters.pattern) {
    const value = `"${filters.pattern.replace(FILTER_QUOTED_SPECIAL, "\\$&")}"`;
    query = query.or(`name.ilike.${value},course_name.ilike.${value}`);
  }
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.courseId) query = query.eq("course_id", filters.courseId);
  if (filters.mode) query = query.eq("mode", filters.mode);
  if (filters.month !== undefined) query = query.eq("start_month", filters.month);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(range.from, range.to);
  if (error) fail("read", error.code);
  return (data as unknown[]).map((row) => batchRowSchema.parse(row));
}

/** How many batches match the filters, by status. */
export async function countBatches(filters: BatchFilters): Promise<BatchCountRow[]> {
  const { data, error } = await createUntypedAdminClient().rpc("batch_counts", {
    p_pattern: filters.pattern,
    p_course_id: filters.courseId ?? null,
    p_mode: filters.mode ?? null,
    p_month: filters.month ?? null,
  });
  if (error) fail("count", error.code);
  return (data as unknown[]).map((row) => batchCountRowSchema.parse(row));
}

/** The batch, or null when there is none with that id. */
export async function findBatch(id: string): Promise<BatchRow | null> {
  const { data, error } = await view().select(COLUMNS).eq("id", id).maybeSingle();
  if (error) fail("read", error.code);
  return data ? batchRowSchema.parse(data) : null;
}

export async function insertBatch(columns: Record<string, unknown>): Promise<void> {
  const { error } = await table().insert(columns);
  if (error) fail("insert", error.code);
}

/** Changes a batch; false when it does not exist. */
export async function updateBatch(id: string, columns: Record<string, unknown>): Promise<boolean> {
  const { data, error } = await table().update(columns).eq("id", id).select("id");
  if (error) fail("update", error.code);
  return data.length > 0;
}

/** Deletes a batch; false when it does not exist. */
export async function deleteBatch(id: string): Promise<boolean> {
  const { data, error } = await table().delete().eq("id", id).select("id");
  if (error) fail("delete", error.code);
  return data.length > 0;
}
