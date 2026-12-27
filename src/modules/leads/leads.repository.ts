import type { FollowUpChannel, LeadStatus } from "@/constants/enum";
import { FILTER_QUOTED_SPECIAL } from "@/constants/regex";
import { createUntypedAdminClient } from "@/lib/supabase";
import {
  leadRowSchema,
  statusCountRowSchema,
  type LeadRow,
  type StatusCountRow,
} from "@/constants/schema";

const COLUMNS =
  "id, full_name, phone, email, course_id, course_interest_label, target_year, message, " +
  "status, notes, follow_up_at, follow_up_channel, follow_up_note, received_at";

/** What a list or count is narrowed by; null means "any". */
export type LeadFilters = {
  pattern: string | null;
  courseId: string | null;
  from: string | null;
  to: string | null;
};

const SEARCHED = ["full_name", "phone", "course_interest_label"];

/** An "any searched column contains it" filter. */
function matchAny(pattern: string): string {
  // The filter is sent as text, so the value is quoted to keep commas and brackets in it.
  const value = `"${pattern.replace(FILTER_QUOTED_SPECIAL, "\\$&")}"`;
  return SEARCHED.map((column) => `${column}.ilike.${value}`).join(",");
}

const table = () => createUntypedAdminClient().from("leads");

function fail(action: string, code: string): never {
  // The client leaves the code empty when the database could not be reached.
  throw new Error(`leads ${action} failed: ${code || "no response"}`);
}

const toRows = (data: unknown[]) => data.map((row) => leadRowSchema.parse(row));

/** Matching leads, newest first. */
export async function findLeads(
  filters: LeadFilters,
  status: LeadStatus | null,
  range: { from: number; to: number },
): Promise<LeadRow[]> {
  let query = table().select(COLUMNS);
  if (filters.pattern) query = query.or(matchAny(filters.pattern));
  if (filters.courseId) query = query.eq("course_id", filters.courseId);
  if (filters.from) query = query.gte("received_at", filters.from);
  if (filters.to) query = query.lt("received_at", filters.to);
  if (status) query = query.eq("status", status);
  const { data, error } = await query
    .order("received_at", { ascending: false })
    .order("id", { ascending: false })
    .range(range.from, range.to);
  if (error) fail("read", error.code);
  return toRows(data);
}

/** How many matching leads each status has; statuses with none are absent. */
export async function countLeadsByStatus(filters: LeadFilters): Promise<StatusCountRow[]> {
  const { data, error } = await createUntypedAdminClient().rpc("lead_status_counts", {
    p_pattern: filters.pattern,
    p_course_id: filters.courseId,
    p_from: filters.from,
    p_to: filters.to,
  });
  if (error) fail("count", error.code);
  return (data as unknown[]).map((row) => statusCountRowSchema.parse(row));
}

/** Follow-ups due before `before`, the latest due first, and how many there are. */
export async function findDueFollowUps(
  before: string,
  limit: number,
): Promise<{ rows: LeadRow[]; total: number }> {
  const { data, error, count } = await createUntypedAdminClient()
    .from("leads")
    .select(COLUMNS, { count: "exact" })
    .eq("status", "FOLLOW_UP")
    .lt("follow_up_at", before)
    .order("follow_up_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);
  if (error) fail("read", error.code);
  return { rows: toRows(data), total: count ?? data.length };
}

/** The leads with these ids, newest first. */
export async function findLeadsByIds(ids: string[]): Promise<LeadRow[]> {
  const { data, error } = await table()
    .select(COLUMNS)
    .in("id", ids)
    .order("received_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) fail("read", error.code);
  return toRows(data);
}

/** Changes columns of one lead. False when it does not exist. */
export async function updateLead(id: string, patch: Record<string, unknown>): Promise<boolean> {
  const { data, error } = await table().update(patch).eq("id", id).select("id");
  if (error) fail("update", error.code);
  return data.length > 0;
}

/** Sets the status of several leads and returns how many existed. */
export async function updateLeadsStatus(
  ids: string[],
  status: LeadStatus,
  adminId: string,
): Promise<number> {
  const patch = { status, updated_by: adminId };
  const { data, error } = await table().update(patch).in("id", ids).select("id");
  if (error) fail("update", error.code);
  return data.length;
}

/** Deletes leads and returns how many existed. */
export async function deleteLeads(ids: string[]): Promise<number> {
  const { data, error } = await table().delete().in("id", ids).select("id");
  if (error) fail("delete", error.code);
  return data.length;
}

/** Appends an internal note. False when the lead does not exist. */
export async function appendLeadNote(id: string, adminId: string, body: string): Promise<boolean> {
  const args = { p_lead_id: id, p_author_id: adminId, p_body: body };
  const { data, error } = await createUntypedAdminClient().rpc("add_lead_note", args);
  if (error) fail("note", error.code);
  return data === true;
}

/** Saves a follow-up with its activity note. False when the lead does not exist. */
export async function saveFollowUp(
  id: string,
  adminId: string,
  followUp: { at: string; channel: FollowUpChannel; note: string; activity: string },
): Promise<boolean> {
  const { data, error } = await createUntypedAdminClient().rpc("schedule_lead_follow_up", {
    p_lead_id: id,
    p_author_id: adminId,
    p_at: followUp.at,
    p_channel: followUp.channel,
    p_note: followUp.note || null,
    p_activity: followUp.activity,
  });
  if (error) fail("follow-up", error.code);
  return data === true;
}
