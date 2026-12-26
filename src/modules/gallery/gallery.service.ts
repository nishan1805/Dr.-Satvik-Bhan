import { GALLERY_BUCKET, GALLERY_UPLOAD } from "@/constants";
import { ERROR_CODES, HTTP_STATUS } from "@/constants/enum";
import { toLikePattern } from "@/constants/regex";
import type {
  GalleryCreate,
  GalleryListQuery,
  GalleryPhoto,
  PhotoPatch,
  PhotoRow,
  UploadRequest,
  UploadTarget,
} from "@/constants/schema-gallery";
import { AppError } from "@/lib/errors";
import { clampPage, pageRange } from "@/lib/utils";
import { GALLERY_RESPONSES } from "@/messages";
import * as media from "@/modules/media/media.service";
import * as repository from "./gallery.repository";

export type PhotoPage = { photos: GalleryPhoto[]; total: number; page: number; pageSize: number };

const missing = () =>
  new AppError(ERROR_CODES.notFound, GALLERY_RESPONSES.notFound, HTTP_STATUS.notFound);

const toPhoto = (row: PhotoRow): GalleryPhoto => ({
  id: row.id,
  title: row.title,
  altText: row.alt_text,
  isVisible: row.is_visible,
  url: media.fileUrl(GALLERY_BUCKET, row.asset.storage_path),
  fileName: row.asset.file_name,
  mimeType: row.asset.mime_type,
  sizeBytes: row.asset.size_bytes,
});

/** One page of the gallery. */
export async function listPhotos(query: GalleryListQuery): Promise<PhotoPage> {
  const pattern = toLikePattern(query.q);
  const { pageSize } = query;
  const [total, requested] = await Promise.all([
    repository.countPhotos(pattern),
    repository.findPhotos(pattern, pageRange(query.page, pageSize)),
  ]);
  const page = clampPage(query.page, total, pageSize);
  const isRequested = page === query.page || !total;
  const rows = isRequested
    ? requested
    : await repository.findPhotos(pattern, pageRange(page, pageSize));
  return { photos: rows.map(toPhoto), total, page, pageSize };
}

/** A place to upload each file, in the order they were given. */
export function createUploadTargets({ files }: UploadRequest): Promise<UploadTarget[]> {
  return Promise.all(files.map((file) => media.createUploadTarget(GALLERY_BUCKET, file.type)));
}

/** Records uploaded files after checking what is really in storage. */
export async function createPhotos(input: GalleryCreate, adminId: string): Promise<number> {
  const found = await Promise.all(
    input.photos.map(async (photo) => ({
      photo,
      file: await media.inspectUpload(GALLERY_BUCKET, photo.path, GALLERY_UPLOAD.types),
    })),
  );
  const rows: repository.NewPhoto[] = [];
  for (const { photo, file } of found) {
    if (!file) continue;
    rows.push({
      storage_path: photo.path,
      file_name: photo.fileName,
      mime_type: file.mime,
      size_bytes: file.size,
      title: photo.title,
      alt_text: photo.altText,
    });
  }
  const bad = found.filter(({ file }) => !file);
  if (bad.length) {
    // Only the broken files are removed: a good path may already belong to a saved photo.
    const paths = bad.map(({ photo }) => photo.path);
    await media.removeStoredFiles(GALLERY_BUCKET, paths);
    const message = GALLERY_RESPONSES.badUpload(bad[0].photo.fileName);
    throw new AppError(ERROR_CODES.validation, message, HTTP_STATUS.badRequest);
  }
  await repository.insertPhotos(rows, input.isVisible, adminId);
  return rows.length;
}

/** Saves what was sent: the edit popup, or only the ON switch. */
export async function updatePhoto(id: string, patch: PhotoPatch): Promise<void> {
  const columns = { title: patch.title, alt_text: patch.altText, is_visible: patch.isVisible };
  if (!(await repository.updatePhoto(id, columns))) throw missing();
}

/** Deletes the record first, then the file. */
export async function removePhoto(id: string): Promise<void> {
  const paths = await repository.deletePhoto(id);
  if (!paths) throw missing();
  await media.removeStoredFiles(GALLERY_BUCKET, paths);
}
