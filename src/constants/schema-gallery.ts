// Gallery schemas. Kept apart from schema.ts, which is at the file size limit.
import { z } from "zod";
import { GALLERY_LIMITS, GALLERY_UPLOAD } from "@/constants";
import { UPLOAD_NAME } from "@/constants/regex";
import { listQueryShape } from "@/constants/schema";
import { VALIDATION_MESSAGES } from "@/messages";

const title = z
  .string()
  .trim()
  .min(1, VALIDATION_MESSAGES.photoTitle)
  .max(GALLERY_LIMITS.title, VALIDATION_MESSAGES.photoTitle);
const altText = z
  .string()
  .trim()
  .min(1, VALIDATION_MESSAGES.altText)
  .max(GALLERY_LIMITS.altText, VALIDATION_MESSAGES.altText);

/** Step one of an upload: what is about to be sent. */
export const uploadRequestSchema = z.object({
  files: z
    .array(
      z.object({
        type: z.enum(GALLERY_UPLOAD.types, VALIDATION_MESSAGES.photoType),
        size: z
          .number()
          .int()
          .positive()
          .max(GALLERY_UPLOAD.maxBytes, VALIDATION_MESSAGES.photoSize),
      }),
    )
    .min(1)
    .max(GALLERY_UPLOAD.maxFiles, VALIDATION_MESSAGES.photoCount),
});
export type UploadRequest = z.infer<typeof uploadRequestSchema>;

/** Step two: the uploaded files and what the admin wrote about them. */
export const galleryCreateSchema = z.object({
  isVisible: z.boolean(),
  photos: z
    .array(
      z.object({
        path: z.string().regex(UPLOAD_NAME),
        fileName: z.string().trim().min(1).max(GALLERY_LIMITS.fileName),
        title,
        altText,
      }),
    )
    .min(1)
    .max(GALLERY_UPLOAD.maxFiles, VALIDATION_MESSAGES.photoCount)
    .refine((photos) => new Set(photos.map((photo) => photo.path)).size === photos.length),
});
export type GalleryCreate = z.infer<typeof galleryCreateSchema>;

/** Edit popup; also the shape of the ON switch, which sends one field. */
export const photoFieldsSchema = z.object({ title, altText, isVisible: z.boolean() });
export type PhotoFields = z.infer<typeof photoFieldsSchema>;
export const photoPatchSchema = photoFieldsSchema.partial();
export type PhotoPatch = z.infer<typeof photoPatchSchema>;

/** The upload popup: each picked file with its two texts. */
export const uploadFormSchema = z.object({
  isVisible: z.boolean(),
  photos: z
    .array(z.object({ file: z.custom<File>(), title, altText }))
    .min(1)
    .max(GALLERY_UPLOAD.maxFiles, VALIDATION_MESSAGES.photoCount),
});
export type UploadForm = z.infer<typeof uploadFormSchema>;

export const galleryListQuerySchema = z.object(listQueryShape);
export type GalleryListQuery = z.infer<typeof galleryListQuerySchema>;

export const photoRowSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  alt_text: z.string(),
  is_visible: z.boolean(),
  created_at: z.string(),
  asset: z.object({
    storage_path: z.string(),
    file_name: z.string(),
    mime_type: z.string(),
    size_bytes: z.number(),
  }),
});
export type PhotoRow = z.infer<typeof photoRowSchema>;

/** A photo as the screens see it. */
export type GalleryPhoto = {
  id: string;
  title: string;
  altText: string;
  isVisible: boolean;
  url: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
};

/** Where the browser sends one file, and the name it will have. */
export type UploadTarget = { path: string; url: string };
