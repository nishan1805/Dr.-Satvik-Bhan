import { randomUUID } from "node:crypto";
import { IMAGE_UPLOAD } from "@/constants";
import { ERROR_CODES, HTTP_STATUS } from "@/constants/enum";
import { AppError } from "@/lib/errors";
import { VALIDATION_MESSAGES } from "@/messages";
import * as repository from "./media.repository";

// The first bytes say what a file really is, whatever its name or declared type.
const SIGNATURES = [
  { mime: "image/png", extension: "png", parts: [{ at: 0, bytes: "\x89PNG\r\n\x1a\n" }] },
  { mime: "image/jpeg", extension: "jpg", parts: [{ at: 0, bytes: "\xff\xd8\xff" }] },
  {
    mime: "image/webp",
    extension: "webp",
    parts: [
      { at: 0, bytes: "RIFF" },
      { at: 8, bytes: "WEBP" },
    ],
  },
  { mime: "application/pdf", extension: "pdf", parts: [{ at: 0, bytes: "%PDF-" }] },
];
const SIGNATURE_LENGTH = 12;

function detectType(start: Uint8Array) {
  return SIGNATURES.find((type) =>
    type.parts.every(({ at, bytes }) =>
      [...bytes].every((char, index) => start[at + index] === char.charCodeAt(0)),
    ),
  );
}

export type CheckedImage = {
  bytes: ArrayBuffer;
  mime: string;
  extension: string;
  name: string;
};

function invalidImage(field: string, message: string): AppError {
  const fields = { [field]: message };
  return new AppError(ERROR_CODES.validation, message, HTTP_STATUS.badRequest, fields);
}

/** Accepts a JPG or PNG within the size limit; errors name the form field. */
export async function checkImage(file: File, field: string): Promise<CheckedImage> {
  if (file.size > IMAGE_UPLOAD.maxBytes) throw invalidImage(field, VALIDATION_MESSAGES.imageSize);
  const bytes = await file.arrayBuffer();
  const found = detectType(new Uint8Array(bytes));
  const allowed: readonly string[] = IMAGE_UPLOAD.types;
  if (!found || !allowed.includes(found.mime)) {
    throw invalidImage(field, VALIDATION_MESSAGES.imageType);
  }
  return { bytes, mime: found.mime, extension: found.extension, name: file.name.slice(0, 200) };
}

/** Uploads under a new name of our own and returns the asset id. */
export async function storeImage(
  bucket: string,
  image: CheckedImage,
  adminId: string,
): Promise<string> {
  const path = `${randomUUID()}.${image.extension}`;
  await repository.uploadFile(bucket, path, image.bytes, image.mime);
  return repository.insertAsset({
    bucket,
    storage_path: path,
    file_name: image.name,
    mime_type: image.mime,
    size_bytes: image.bytes.byteLength,
    uploaded_by: adminId,
  });
}

/** Removes files from storage. The database no longer points at them, so a failure is only logged. */
export async function removeStoredFiles(bucket: string, paths: string[]): Promise<void> {
  if (!paths.length) return;
  await repository.removeFiles(bucket, paths).catch((error: Error) => {
    console.error(`${error.name}: ${error.message}`);
  });
}

/** Undoes uploads whose record never got used. */
export async function discardImages(bucket: string, assetIds: string[]): Promise<void> {
  if (!assetIds.length) return;
  await removeStoredFiles(bucket, await repository.deleteUnusedAssets(assetIds));
}

/** The address a browser loads the file from. */
export const fileUrl = (bucket: string, path: string) => repository.publicUrl(bucket, path);

/** A new name in the bucket and the one-time address the browser uploads it to. */
export async function createUploadTarget(bucket: string, mime: string) {
  const extension = SIGNATURES.find((type) => type.mime === mime)?.extension;
  const path = `${randomUUID()}.${extension}`;
  return { path, url: await repository.createUploadUrl(bucket, path) };
}

/** What an uploaded file really is, or null when it is missing or not one of `allowed`. */
export async function inspectUpload(bucket: string, path: string, allowed: readonly string[]) {
  const file = await repository.readFileStart(bucket, path, SIGNATURE_LENGTH);
  const type = file && detectType(file.bytes);
  return file && type && allowed.includes(type.mime) ? { mime: type.mime, size: file.size } : null;
}

/** Records a file the browser uploaded and returns the asset id. */
export function recordUpload(
  bucket: string,
  file: { path: string; fileName: string; mime: string; size: number },
  adminId: string,
): Promise<string> {
  return repository.insertAsset({
    bucket,
    storage_path: file.path,
    file_name: file.fileName,
    mime_type: file.mime,
    size_bytes: file.size,
    uploaded_by: adminId,
  });
}
