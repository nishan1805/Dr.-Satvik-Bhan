import { randomUUID } from "node:crypto";
import { IMAGE_UPLOAD } from "@/constants";
import { ERROR_CODES, HTTP_STATUS } from "@/constants/enum";
import { AppError } from "@/lib/errors";
import { VALIDATION_MESSAGES } from "@/messages";
import * as repository from "./media.repository";

// The first bytes say what a file really is, whatever its name or declared type.
const SIGNATURES = [
  { mime: "image/png", extension: "png", bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { mime: "image/jpeg", extension: "jpg", bytes: [0xff, 0xd8, 0xff] },
];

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
  const start = new Uint8Array(bytes, 0, Math.min(8, bytes.byteLength));
  const found = SIGNATURES.find((type) => type.bytes.every((byte, index) => start[index] === byte));
  if (!found) throw invalidImage(field, VALIDATION_MESSAGES.imageType);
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
