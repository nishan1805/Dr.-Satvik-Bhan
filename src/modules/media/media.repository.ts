import { createUntypedAdminClient } from "@/lib/supabase";

export type AssetRow = {
  bucket: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  uploaded_by: string;
};

function fail(action: string, message: string): never {
  throw new Error(`media ${action} failed: ${message || "no response"}`);
}

/** Puts a file into a storage bucket. */
export async function uploadFile(
  bucket: string,
  path: string,
  bytes: ArrayBuffer,
  contentType: string,
): Promise<void> {
  const storage = createUntypedAdminClient().storage.from(bucket);
  const { error } = await storage.upload(path, bytes, { contentType });
  if (error) fail("upload", error.name);
}

/** Removes files from a storage bucket. */
export async function removeFiles(bucket: string, paths: string[]): Promise<void> {
  const { error } = await createUntypedAdminClient().storage.from(bucket).remove(paths);
  if (error) fail("remove", error.name);
}

/** The public address of a file in a public bucket. */
export function publicUrl(bucket: string, path: string): string {
  return createUntypedAdminClient().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

/** Records an uploaded file and returns its id. */
export async function insertAsset(row: AssetRow): Promise<string> {
  const { data, error } = await createUntypedAdminClient()
    .from("media_assets")
    .insert(row)
    .select("id")
    .single();
  if (error) fail("insert", error.code);
  return data.id as string;
}

/** Deletes the records nothing uses any more and returns their storage paths. */
export async function deleteUnusedAssets(ids: string[]): Promise<string[]> {
  const client = createUntypedAdminClient();
  const { data, error } = await client.rpc("remove_unused_media", { p_ids: ids });
  if (error) fail("delete", error.code);
  return data as string[];
}

/** A one-time address that accepts one file at this path. */
export async function createUploadUrl(bucket: string, path: string): Promise<string> {
  const storage = createUntypedAdminClient().storage.from(bucket);
  const { data, error } = await storage.createSignedUploadUrl(path);
  if (error) fail("sign", error.name);
  return data.signedUrl;
}

/** The first bytes of a public file and its full size; null when there is no such file. */
export async function readFileStart(
  bucket: string,
  path: string,
  length: number,
): Promise<{ bytes: Uint8Array; size: number } | null> {
  const headers = { range: `bytes=0-${length - 1}` };
  const response = await fetch(publicUrl(bucket, path), { headers, cache: "no-store" });
  if (response.status === 400 || response.status === 404) return null;
  if (!response.ok) fail("check", String(response.status));
  // "bytes 0-11/34567" for a part, or only a length when the whole file came.
  const total = response.headers.get("content-range")?.split("/")[1];
  const size = Number(total ?? response.headers.get("content-length"));
  return { bytes: new Uint8Array(await response.arrayBuffer()), size };
}
