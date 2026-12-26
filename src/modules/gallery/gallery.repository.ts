import { FILTER_QUOTED_SPECIAL } from "@/constants/regex";
import { photoRowSchema, type PhotoRow } from "@/constants/schema-gallery";
import { createUntypedAdminClient } from "@/lib/supabase";

const COLUMNS =
  "id, title, alt_text, is_visible, created_at, " +
  "asset:media_assets!inner(storage_path, file_name, mime_type, size_bytes)";

/** One row per uploaded file, as `add_gallery_photos` reads it. */
export type NewPhoto = {
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  title: string;
  alt_text: string;
};

const table = () => createUntypedAdminClient().from("gallery_photos");

function fail(action: string, code: string): never {
  throw new Error(`gallery ${action} failed: ${code || "no response"}`);
}

const titleFilter = (pattern: string) => `"${pattern.replace(FILTER_QUOTED_SPECIAL, "\\$&")}"`;

/** One page of photos, newest first. */
export async function findPhotos(
  pattern: string | null,
  range: { from: number; to: number },
): Promise<PhotoRow[]> {
  let query = table().select(COLUMNS);
  if (pattern) query = query.or(`title.ilike.${titleFilter(pattern)}`);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    // Photos uploaded together share a time.
    .order("title")
    .order("id")
    .range(range.from, range.to);
  if (error) fail("read", error.code);
  return (data as unknown[]).map((row) => photoRowSchema.parse(row));
}

/** How many photos match the search. */
export async function countPhotos(pattern: string | null): Promise<number> {
  let query = table().select("id", { count: "exact", head: true });
  if (pattern) query = query.or(`title.ilike.${titleFilter(pattern)}`);
  const { count, error } = await query;
  if (error) fail("count", error.code);
  return count ?? 0;
}

/** Records a batch of files and photos in one transaction. */
export async function insertPhotos(
  photos: NewPhoto[],
  isVisible: boolean,
  adminId: string,
): Promise<void> {
  const args = { p_photos: photos, p_is_visible: isVisible, p_admin_id: adminId };
  const { error } = await createUntypedAdminClient().rpc("add_gallery_photos", args);
  if (error) fail("insert", error.code);
}

/** False when the photo does not exist. */
export async function updatePhoto(id: string, columns: Record<string, unknown>): Promise<boolean> {
  const { data, error } = await table().update(columns).eq("id", id).select("id");
  if (error) fail("update", error.code);
  return data.length > 0;
}

/** Deletes a photo; returns the files nothing uses now, or null when there was no photo. */
export async function deletePhoto(id: string): Promise<string[] | null> {
  const client = createUntypedAdminClient();
  const { data, error } = await client.rpc("delete_gallery_photo", { p_id: id });
  if (error) fail("delete", error.code);
  return data as string[] | null;
}
