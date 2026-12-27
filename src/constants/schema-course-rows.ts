// The database rows of courses, checked as they are read.
import { z } from "zod";
import {
  COURSE_CATEGORIES,
  COURSE_LANGUAGES,
  COURSE_MODES,
  COURSE_STATUSES,
  STUDENT_TYPES,
} from "@/constants/enum";

export const modeRowSchema = z.object({
  mode: z.enum(COURSE_MODES),
  fee_inr: z.number().nullable(),
  original_fee_inr: z.number().nullable(),
});
export type CourseModeRow = z.infer<typeof modeRowSchema>;

const fileRow = z
  .object({
    id: z.uuid(),
    storage_path: z.string(),
    file_name: z.string(),
    size_bytes: z.number(),
  })
  .nullable();

export const courseListRowSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  category: z.enum(COURSE_CATEGORIES).nullable(),
  duration_label: z.string().nullable(),
  language: z.enum(COURSE_LANGUAGES).nullable(),
  student_type: z.enum(STUDENT_TYPES).nullable(),
  target_years: z.array(z.number()),
  course_modes: z.array(modeRowSchema),
  is_fee_tba: z.boolean(),
  batches: z.array(z.object({ count: z.number() })),
  status: z.enum(COURSE_STATUSES),
  is_visible: z.boolean(),
  thumbnail: fileRow,
});
export type CourseListRow = z.infer<typeof courseListRowSchema>;

const featureRowSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  short_note: z.string().nullable(),
  is_reusable: z.boolean(),
});
const faqRowSchema = z.object({
  id: z.uuid(),
  question: z.string(),
  answer: z.string(),
  is_reusable: z.boolean(),
});

export const courseDetailRowSchema = courseListRowSchema.extend({
  slug: z.string().nullable(),
  short_description: z.string().nullable(),
  long_description: z.string().nullable(),
  allow_instalments: z.boolean(),
  upclass_checkout_url: z.string().nullable(),
  page_title: z.string().nullable(),
  is_featured_home: z.boolean(),
  published_at: z.string().nullable(),
  updated_at: z.string(),
  brochure: fileRow,
  syllabus_modules: z.array(
    z.object({
      id: z.uuid(),
      title: z.string(),
      topics: z.string().nullable(),
      lecture_count: z.number().nullable(),
      estimated_duration: z.string().nullable(),
    }),
  ),
  preview_lectures: z.array(
    z.object({
      id: z.uuid(),
      title: z.string(),
      video_url: z.string(),
      duration_seconds: z.number().nullable(),
      topic_tag: z.string().nullable(),
    }),
  ),
  course_features: z.array(z.object({ features: featureRowSchema })),
  course_faqs: z.array(z.object({ faqs: faqRowSchema })),
});
export type CourseDetailRow = z.infer<typeof courseDetailRowSchema>;

const linkCount = z.array(z.object({ count: z.number() }));
export const featureLibraryRowSchema = featureRowSchema.extend({ course_features: linkCount });
export const faqLibraryRowSchema = faqRowSchema.extend({ course_faqs: linkCount });

export const courseCountRowSchema = z.object({
  status: z.enum(COURSE_STATUSES),
  total: z.coerce.number(),
});
export type CourseCountRow = z.infer<typeof courseCountRowSchema>;

export const deletedCoursesSchema = z.object({
  removed: z.number(),
  removed_paths: z.array(z.string()),
});
