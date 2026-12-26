// Course schemas. Kept apart from schema.ts, which is at the file size limit.
import { z } from "zod";
import { BULK_MAX_IDS, COURSE_LIMITS, COURSE_UPLOADS, LECTURE_HOSTS } from "@/constants";
import {
  COURSE_CATEGORIES,
  COURSE_LANGUAGES,
  COURSE_MODES,
  COURSE_STATUSES,
  STUDENT_TYPES,
} from "@/constants/enum";
import { COURSE_SLUG, parseClock } from "@/constants/regex";
import { listQueryShape } from "@/constants/schema";
import { COURSE_VALIDATION as MESSAGES } from "@/messages";

// A cleared form field sends "", which means "no value".
const emptyToNull = (value: unknown) => (value === "" ? null : value);

const optionalText = (max: number) =>
  z.preprocess(emptyToNull, z.string().trim().max(max, MESSAGES.tooLong(max)).nullable());

const requiredText = (max: number, message: string) =>
  z.string().trim().min(1, message).max(max, MESSAGES.tooLong(max));

const optionalChoice = <const Values extends readonly string[]>(values: Values) =>
  z.preprocess(emptyToNull, z.enum(values).nullable());

const amount = (max: number, message: string) =>
  z.preprocess(emptyToNull, z.coerce.number(message).min(0, message).max(max, message).nullable());

const fee = amount(COURSE_LIMITS.fee, MESSAGES.fee);

const isLectureUrl = (value: string) => {
  if (!URL.canParse(value)) return false;
  const { protocol, hostname } = new URL(value);
  const isAllowed = (host: string) => hostname === host || hostname.endsWith(`.${host}`);
  return protocol === "https:" && LECTURE_HOSTS.some(isAllowed);
};

/** Step 1. */
const basicsShape = {
  name: requiredText(COURSE_LIMITS.name, MESSAGES.name),
  category: optionalChoice(COURSE_CATEGORIES),
  mode: optionalChoice(COURSE_MODES),
  durationLabel: optionalText(COURSE_LIMITS.duration),
  language: optionalChoice(COURSE_LANGUAGES),
  studentType: optionalChoice(STUDENT_TYPES),
  targetYears: z.array(z.number().int().min(2000).max(2100)).max(10),
};

/** Step 2. */
const pricingShape = {
  feeInr: fee,
  originalFeeInr: fee,
  allowInstalments: z.boolean(),
  isFeeTba: z.boolean(),
  checkoutUrl: z.preprocess(
    emptyToNull,
    z
      .url({ protocol: /^https$/, error: MESSAGES.checkoutUrl })
      .max(COURSE_LIMITS.url, MESSAGES.tooLong(COURSE_LIMITS.url))
      .nullable(),
  ),
};

/** Steps 3 and 4. */
const contentShape = {
  shortDescription: optionalText(COURSE_LIMITS.shortDescription),
  longDescription: optionalText(COURSE_LIMITS.longDescription),
  slug: z.preprocess(
    emptyToNull,
    z.string().max(COURSE_LIMITS.slug, MESSAGES.slug).regex(COURSE_SLUG, MESSAGES.slug).nullable(),
  ),
  pageTitle: optionalText(COURSE_LIMITS.pageTitle),
};

/** A file the browser has just put into storage; null removes the saved one. */
const uploadedFile = z
  .object({ path: z.string().max(80), fileName: z.string().max(COURSE_LIMITS.fileName) })
  .nullable();

type Fees = { feeInr?: number | null; originalFeeInr?: number | null };
const isFeeOrderValid = ({ feeInr, originalFeeInr }: Fees) =>
  feeInr == null || originalFeeInr == null || originalFeeInr >= feeInr;
const feeOrderError = { path: ["originalFeeInr"], error: MESSAGES.originalFee };

export const courseBasicsSchema = z.object(basicsShape);
export const coursePricingSchema = z.object(pricingShape).refine(isFeeOrderValid, feeOrderError);
export const courseDescriptionsSchema = z.object({
  shortDescription: contentShape.shortDescription,
  longDescription: contentShape.longDescription,
});
export const courseSeoSchema = z.object({
  slug: contentShape.slug,
  pageTitle: contentShape.pageTitle,
});

/** A new course: step 1, saved as a draft. */
export const courseCreateSchema = z.object({
  ...basicsShape,
  thumbnail: uploadedFile.optional(),
});
export type CourseCreate = z.infer<typeof courseCreateSchema>;

/** One saved step: only the fields it shows are sent. */
export const coursePatchSchema = z
  .object({
    ...basicsShape,
    ...pricingShape,
    ...contentShape,
    thumbnail: uploadedFile,
    brochure: uploadedFile,
  })
  .partial()
  .refine(isFeeOrderValid, feeOrderError);
export type CoursePatch = z.infer<typeof coursePatchSchema>;

/** Publishing, the status menu, the Visible switch and "Feature on homepage". */
export const courseStatusSchema = z.object({
  status: z.enum(COURSE_STATUSES).optional(),
  isVisible: z.boolean().optional(),
  isFeaturedHome: z.boolean().optional(),
});
export type CourseStatusChange = z.infer<typeof courseStatusSchema>;

/** Where the browser may upload one course file. */
export const courseUploadSchema = z
  .object({
    kind: z.enum(["thumbnail", "brochure"]),
    type: z.string(),
    size: z.number().int().positive(),
  })
  .refine(({ kind, type }) => (COURSE_UPLOADS[kind].types as readonly string[]).includes(type), {
    error: MESSAGES.fileType,
  })
  .refine(({ kind, size }) => size <= COURSE_UPLOADS[kind].maxBytes, { error: MESSAGES.fileSize });
export type CourseUpload = z.infer<typeof courseUploadSchema>;

export const moduleSchema = z.object({
  title: requiredText(COURSE_LIMITS.itemTitle, MESSAGES.moduleTitle),
  topics: optionalText(COURSE_LIMITS.topics),
  lectureCount: amount(COURSE_LIMITS.lectureCount, MESSAGES.lectureCount),
  estimatedDuration: optionalText(COURSE_LIMITS.estimatedDuration),
});

export const lectureSchema = z.object({
  title: requiredText(COURSE_LIMITS.itemTitle, MESSAGES.lectureTitle),
  videoUrl: z
    .string()
    .trim()
    .max(COURSE_LIMITS.url, MESSAGES.lectureUrl)
    .refine(isLectureUrl, MESSAGES.lectureUrl),
  duration: z
    .string()
    .trim()
    .refine((value) => !value || parseClock(value) !== null, MESSAGES.duration),
  topicTag: optionalText(COURSE_LIMITS.topicTag),
});

export const featureSchema = z.object({
  title: requiredText(COURSE_LIMITS.featureTitle, MESSAGES.featureTitle),
  shortNote: optionalText(COURSE_LIMITS.featureNote),
  isReusable: z.boolean(),
});

export const faqSchema = z.object({
  question: requiredText(COURSE_LIMITS.question, MESSAGES.question),
  answer: requiredText(COURSE_LIMITS.answer, MESSAGES.answer),
  isReusable: z.boolean(),
});

/** The form and body of each kind of item. */
export const ITEM_SCHEMAS = {
  modules: moduleSchema,
  lectures: lectureSchema,
  features: featureSchema,
  faqs: faqSchema,
};
export type ModuleInput = z.infer<typeof moduleSchema>;
export type LectureInput = z.infer<typeof lectureSchema>;
export type FeatureInput = z.infer<typeof featureSchema>;
export type FaqInput = z.infer<typeof faqSchema>;
export type ItemInput = ModuleInput | LectureInput | FeatureInput | FaqInput;

/** Ticking or unticking a shared feature or FAQ. */
export const itemLinkSchema = z.object({ isLinked: z.boolean() });

const idList = z.array(z.uuid()).min(1).max(BULK_MAX_IDS);
export const courseIdsSchema = z.object({ ids: idList });

/** `?ids=a,b,c` of the CSV export. */
export const courseExportSchema = z.object({
  ids: z
    .string()
    .transform((value) => value.split(","))
    .pipe(idList),
});

/** URL filters of the list; a bad value falls back to its default. */
export const courseListQuerySchema = z.object({
  ...listQueryShape,
  status: z.enum(COURSE_STATUSES).optional().catch(undefined),
  category: z.enum(COURSE_CATEGORIES).optional().catch(undefined),
  mode: z.enum(COURSE_MODES).optional().catch(undefined),
  year: z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
  language: z.enum(COURSE_LANGUAGES).optional().catch(undefined),
  student: z.enum(STUDENT_TYPES).optional().catch(undefined),
});
export type CourseListQuery = z.infer<typeof courseListQuerySchema>;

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
  mode: z.enum(COURSE_MODES).nullable(),
  duration_label: z.string().nullable(),
  language: z.enum(COURSE_LANGUAGES).nullable(),
  student_type: z.enum(STUDENT_TYPES).nullable(),
  target_years: z.array(z.number()),
  fee_inr: z.number().nullable(),
  is_fee_tba: z.boolean(),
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
  original_fee_inr: z.number().nullable(),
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
