// Syllabus modules, preview lectures, features and FAQs of a course.
import type { SharedItemKind } from "@/constants/enum";
import { faqLibraryRowSchema, featureLibraryRowSchema } from "@/constants/schema-course-rows";
import { createUntypedAdminClient } from "@/lib/supabase";

/** Postgres: the row points at something that does not exist. */
const MISSING_REFERENCE = "23503";

const SHARED = {
  features: {
    link: "course_features",
    column: "feature_id",
    add: "add_course_feature",
    select: "id, title, short_note, is_reusable, course_features(count)",
  },
  faqs: {
    link: "course_faqs",
    column: "faq_id",
    add: "add_course_faq",
    select: "id, question, answer, is_reusable, course_faqs(count)",
  },
} as const;

function fail(action: string, code: string): never {
  throw new Error(`course items ${action} failed: ${code || "no response"}`);
}

/** The reusable items and the ones this course already has, newest first. */
async function findShared(kind: SharedItemKind, linkedIds: string[]) {
  let query = createUntypedAdminClient().from(kind).select(SHARED[kind].select);
  query = linkedIds.length
    ? query.or(`is_reusable.eq.true,id.in.(${linkedIds.join(",")})`)
    : query.eq("is_reusable", true);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) fail("read", error.code);
  return data as unknown[];
}

export async function findFeatures(linkedIds: string[]) {
  const rows = await findShared("features", linkedIds);
  return rows.map((row) => featureLibraryRowSchema.parse(row));
}

export async function findFaqs(linkedIds: string[]) {
  const rows = await findShared("faqs", linkedIds);
  return rows.map((row) => faqLibraryRowSchema.parse(row));
}

/** Adds a row. False when the course does not exist. */
export async function insertItem(table: string, row: Record<string, unknown>): Promise<boolean> {
  const { error } = await createUntypedAdminClient().from(table).insert(row);
  if (error?.code === MISSING_REFERENCE) return false;
  if (error) fail("insert", error.code);
  return true;
}

/** A new feature or FAQ linked to the course, in one step. False when the course is gone. */
export async function addShared(
  kind: SharedItemKind,
  args: Record<string, unknown>,
): Promise<boolean> {
  const { error } = await createUntypedAdminClient().rpc(SHARED[kind].add, args);
  if (error?.code === MISSING_REFERENCE) return false;
  if (error) fail("insert", error.code);
  return true;
}

/** Changes the row that matches. False when there is none. */
export async function updateItem(
  table: string,
  match: Record<string, string>,
  row: Record<string, unknown>,
): Promise<boolean> {
  const client = createUntypedAdminClient();
  const { data, error } = await client.from(table).update(row).match(match).select("id");
  if (error) fail("update", error.code);
  return data.length > 0;
}

/** Deletes the row that matches. False when there is none. */
export async function deleteItem(table: string, match: Record<string, string>): Promise<boolean> {
  const client = createUntypedAdminClient();
  const { data, error } = await client.from(table).delete().match(match).select("id");
  if (error) fail("delete", error.code);
  return data.length > 0;
}

/** Puts a shared item on a course; doing it twice changes nothing. */
export async function linkItem(kind: SharedItemKind, courseId: string, itemId: string) {
  const { link, column } = SHARED[kind];
  const row = { course_id: courseId, [column]: itemId };
  const { error } = await createUntypedAdminClient()
    .from(link)
    .upsert(row, { onConflict: `course_id,${column}`, ignoreDuplicates: true });
  if (error?.code === MISSING_REFERENCE) return false;
  if (error) fail("link", error.code);
  return true;
}

export async function unlinkItem(kind: SharedItemKind, courseId: string, itemId: string) {
  const { link, column } = SHARED[kind];
  const match = { course_id: courseId, [column]: itemId };
  const { error } = await createUntypedAdminClient().from(link).delete().match(match);
  if (error) fail("unlink", error.code);
}
