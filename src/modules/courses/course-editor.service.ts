// The add and edit screens of one course: its fields, files and content.
import { COURSE_BUCKET, COURSE_LIMITS, COURSE_UPLOADS, type CourseFileKind } from "@/constants";
import { ERROR_CODES, HTTP_STATUS } from "@/constants/enum";
import { toSlug, UPLOAD_NAME } from "@/constants/regex";
import type {
  CourseCreate,
  CourseDetailRow,
  CoursePatch,
  CourseUpload,
} from "@/constants/schema-courses";
import { AppError } from "@/lib/errors";
import { COURSE_RESPONSES } from "@/messages";
import * as media from "@/modules/media/media.service";
import * as items from "./course-items.repository";
import * as repository from "./courses.repository";

const notFound = (message: string = COURSE_RESPONSES.notFound) =>
  new AppError(ERROR_CODES.notFound, message, HTTP_STATUS.notFound);

const invalid = (message: string, fields?: Record<string, string>) =>
  new AppError(ERROR_CODES.validation, message, HTTP_STATUS.badRequest, fields);

/** What a course must have before it can be on the website. */
const PUBLISH_FIELDS = [
  { field: "category", column: "category", label: "Category", step: 1, unlessTba: false },
  { field: "mode", column: "mode", label: "Mode", step: 1, unlessTba: false },
  { field: "feeInr", column: "fee_inr", label: "Fee", step: 2, unlessTba: true },
  {
    field: "checkoutUrl",
    column: "upclass_checkout_url",
    label: "Upclass checkout URL",
    step: 2,
    unlessTba: true,
  },
  { field: "slug", column: "slug", label: "URL slug", step: 4, unlessTba: false },
] as const;

export type Missing = { field: string; label: string; step: number };

export function findMissing(course: Record<string, unknown>): Missing[] {
  return PUBLISH_FIELDS.filter(
    ({ column, unlessTba }) => !(unlessTba && course.is_fee_tba) && course[column] === null,
  ).map(({ field, label, step }) => ({ field, label, step }));
}

export function incomplete(missing: Missing[]): AppError {
  const message = COURSE_RESPONSES.incomplete(missing.map(({ label }) => label));
  return invalid(message, Object.fromEntries(missing.map(({ field, label }) => [field, label])));
}

export async function requireCourse(id: string): Promise<CourseDetailRow> {
  const row = await repository.findCourseDetail(id);
  if (!row) throw notFound();
  return row;
}

/** A slug made from the name that no other course uses. */
export async function freeSlug(name: string): Promise<string> {
  // Room is left for the number.
  const base = toSlug(name, COURSE_LIMITS.slug - 5) || "course";
  const taken = new Set(await repository.findSlugs(base));
  let slug = base;
  for (let number = 2; taken.has(slug); number += 1) slug = `${base}-${number}`;
  return slug;
}

type CourseFile = { name: string; size: number; url: string };

const toFile = (file: CourseDetailRow["thumbnail"]): CourseFile | null =>
  file && {
    name: file.file_name,
    size: file.size_bytes,
    url: media.fileUrl(COURSE_BUCKET, file.storage_path),
  };

function toFields(row: CourseDetailRow) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: row.category,
    mode: row.mode,
    durationLabel: row.duration_label,
    language: row.language,
    studentType: row.student_type,
    targetYears: row.target_years,
    feeInr: row.fee_inr,
    originalFeeInr: row.original_fee_inr,
    allowInstalments: row.allow_instalments,
    isFeeTba: row.is_fee_tba,
    checkoutUrl: row.upclass_checkout_url,
    shortDescription: row.short_description,
    longDescription: row.long_description,
    pageTitle: row.page_title,
    status: row.status,
    isVisible: row.is_visible,
    isFeaturedHome: row.is_featured_home,
    updatedAt: row.updated_at,
    thumbnail: toFile(row.thumbnail),
    brochure: toFile(row.brochure),
    missing: findMissing(row),
  };
}

const toModule = (row: CourseDetailRow["syllabus_modules"][number]) => ({
  id: row.id,
  title: row.title,
  topics: row.topics,
  lectureCount: row.lecture_count,
  estimatedDuration: row.estimated_duration,
});

const toLecture = (row: CourseDetailRow["preview_lectures"][number]) => ({
  id: row.id,
  title: row.title,
  videoUrl: row.video_url,
  durationSeconds: row.duration_seconds,
  topicTag: row.topic_tag,
});

/** Everything the wizard shows. Features and FAQs include the reusable ones not yet ticked. */
export async function getCourse(id: string) {
  const row = await requireCourse(id);
  const featureIds = new Set(row.course_features.map((link) => link.features.id));
  const faqIds = new Set(row.course_faqs.map((link) => link.faqs.id));
  const [features, faqs] = await Promise.all([
    items.findFeatures([...featureIds]),
    items.findFaqs([...faqIds]),
  ]);
  return {
    ...toFields(row),
    modules: row.syllabus_modules.map(toModule),
    lectures: row.preview_lectures.map(toLecture),
    features: features.map((feature) => ({
      id: feature.id,
      title: feature.title,
      shortNote: feature.short_note,
      isReusable: feature.is_reusable,
      isLinked: featureIds.has(feature.id),
      courseCount: feature.course_features[0]?.count ?? 0,
    })),
    faqs: faqs.map((faq) => ({
      id: faq.id,
      question: faq.question,
      answer: faq.answer,
      isReusable: faq.is_reusable,
      isLinked: faqIds.has(faq.id),
      courseCount: faq.course_faqs[0]?.count ?? 0,
    })),
  };
}

export type CourseDetail = Awaited<ReturnType<typeof getCourse>>;

const FIELD_COLUMNS = {
  name: "name",
  category: "category",
  mode: "mode",
  durationLabel: "duration_label",
  language: "language",
  studentType: "student_type",
  targetYears: "target_years",
  feeInr: "fee_inr",
  originalFeeInr: "original_fee_inr",
  allowInstalments: "allow_instalments",
  isFeeTba: "is_fee_tba",
  checkoutUrl: "upclass_checkout_url",
  shortDescription: "short_description",
  longDescription: "long_description",
  slug: "slug",
  pageTitle: "page_title",
} as const;

/** Only the fields that were sent, under their column names. */
function toColumns(patch: CoursePatch): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(FIELD_COLUMNS)
      .map(([field, column]) => [column, patch[field as keyof CoursePatch]] as const)
      .filter(([, value]) => value !== undefined),
  );
}

/** A one-time address for the browser to upload a course file to. */
export function createUploadTarget({ type }: CourseUpload) {
  return media.createUploadTarget(COURSE_BUCKET, type);
}

/** Records an uploaded file after checking what is really in storage. */
async function attachFile(
  kind: CourseFileKind,
  file: { path: string; fileName: string },
  adminId: string,
): Promise<string> {
  const { types, maxBytes } = COURSE_UPLOADS[kind];
  const found = UPLOAD_NAME.test(file.path)
    ? await media.inspectUpload(COURSE_BUCKET, file.path, types)
    : null;
  // The file is left in storage: the path may belong to another saved record.
  if (!found || found.size > maxBytes) throw invalid(COURSE_RESPONSES.badUpload(file.fileName));
  return media.recordUpload(COURSE_BUCKET, { ...file, ...found }, adminId);
}

/** A new draft from step 1; returns its id. */
export async function createCourse(input: CourseCreate, adminId: string): Promise<string> {
  const { thumbnail, ...fields } = input;
  const assetId = thumbnail ? await attachFile("thumbnail", thumbnail, adminId) : null;
  const id = await repository.insertCourse({
    ...toColumns(fields),
    slug: await freeSlug(fields.name),
    thumbnail_asset_id: assetId,
    created_by: adminId,
    updated_by: adminId,
  });
  if (id !== "taken") return id;
  if (assetId) await media.discardImages(COURSE_BUCKET, [assetId]);
  throw invalid(COURSE_RESPONSES.slugTaken);
}

/** Saves one step. A course on the website must stay complete. */
export async function updateCourse(id: string, patch: CoursePatch, adminId: string) {
  const current = await requireCourse(id);
  const columns = toColumns(patch);
  // Courses added before this screen have no address yet; one is made from the name.
  if (!current.slug && patch.slug === undefined) {
    columns.slug = await freeSlug(patch.name ?? current.name);
  }
  if (current.status === "PUBLISHED" || current.status === "UPCOMING") {
    const missing = findMissing({ ...current, ...columns });
    if (missing.length) throw incomplete(missing);
  }
  const added: string[] = [];
  const replaced: string[] = [];
  try {
    for (const kind of ["thumbnail", "brochure"] as const) {
      const file = patch[kind];
      if (file === undefined) continue;
      const assetId = file && (await attachFile(kind, file, adminId));
      if (assetId) added.push(assetId);
      const old = current[kind]?.id;
      if (old) replaced.push(old);
      columns[`${kind}_asset_id`] = assetId;
    }
    const result = await repository.updateCourse(id, { ...columns, updated_by: adminId });
    if (result === false) throw notFound();
    if (result === "taken") {
      throw invalid(COURSE_RESPONSES.slugTaken, { slug: COURSE_RESPONSES.slugTaken });
    }
  } catch (error) {
    await media.discardImages(COURSE_BUCKET, added);
    throw error;
  }
  await media.discardImages(COURSE_BUCKET, replaced);
}
