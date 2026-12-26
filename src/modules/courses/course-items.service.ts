// The content of a course: syllabus modules, preview lectures, features and FAQs.
import {
  ERROR_CODES,
  HTTP_STATUS,
  type CourseItemKind,
  type SharedItemKind,
} from "@/constants/enum";
import { parseClock } from "@/constants/regex";
import type {
  FaqInput,
  FeatureInput,
  ItemInput,
  LectureInput,
  ModuleInput,
} from "@/constants/schema-courses";
import { AppError } from "@/lib/errors";
import { COURSE_RESPONSES } from "@/messages";
import * as items from "./course-items.repository";

const notFound = (message: string) =>
  new AppError(ERROR_CODES.notFound, message, HTTP_STATUS.notFound);

const ITEM_TABLES: Record<CourseItemKind, string> = {
  modules: "syllabus_modules",
  lectures: "preview_lectures",
  features: "features",
  faqs: "faqs",
};

const ITEM_ROWS = {
  modules: (input: ModuleInput) => ({
    title: input.title,
    topics: input.topics,
    lecture_count: input.lectureCount,
    estimated_duration: input.estimatedDuration,
  }),
  lectures: (input: LectureInput) => ({
    title: input.title,
    video_url: input.videoUrl,
    duration_seconds: input.duration ? parseClock(input.duration) : null,
    topic_tag: input.topicTag,
  }),
  features: (input: FeatureInput) => ({
    title: input.title,
    short_note: input.shortNote,
    is_reusable: input.isReusable,
  }),
  faqs: (input: FaqInput) => ({
    question: input.question,
    answer: input.answer,
    is_reusable: input.isReusable,
  }),
};

// The route validates the body against the schema of this kind.
const toRow = (kind: CourseItemKind, input: ItemInput): Record<string, unknown> =>
  (ITEM_ROWS[kind] as (value: ItemInput) => Record<string, unknown>)(input);

const isShared = (kind: CourseItemKind): kind is SharedItemKind =>
  kind === "features" || kind === "faqs";

// Modules and lectures belong to one course, so the course has to match too.
const itemMatch = (
  courseId: string,
  kind: CourseItemKind,
  itemId: string,
): Record<string, string> =>
  isShared(kind) ? { id: itemId } : { id: itemId, course_id: courseId };

export async function addItem(courseId: string, kind: CourseItemKind, input: ItemInput) {
  const row = toRow(kind, input);
  const isAdded = isShared(kind)
    ? await items.addShared(kind, {
        p_course_id: courseId,
        ...Object.fromEntries(Object.entries(row).map(([key, value]) => [`p_${key}`, value])),
      })
    : await items.insertItem(ITEM_TABLES[kind], { ...row, course_id: courseId });
  if (!isAdded) throw notFound(COURSE_RESPONSES.notFound);
}

export async function updateItem(
  courseId: string,
  kind: CourseItemKind,
  itemId: string,
  input: ItemInput,
) {
  const match = itemMatch(courseId, kind, itemId);
  const isSaved = await items.updateItem(ITEM_TABLES[kind], match, toRow(kind, input));
  if (!isSaved) throw notFound(COURSE_RESPONSES.itemNotFound);
}

/** A feature or FAQ is deleted for every course that has it. */
export async function removeItem(courseId: string, kind: CourseItemKind, itemId: string) {
  const isRemoved = await items.deleteItem(ITEM_TABLES[kind], itemMatch(courseId, kind, itemId));
  if (!isRemoved) throw notFound(COURSE_RESPONSES.itemNotFound);
}

export async function setItemLinked(
  courseId: string,
  kind: CourseItemKind,
  itemId: string,
  isLinked: boolean,
) {
  if (!isShared(kind)) throw notFound(COURSE_RESPONSES.itemNotFound);
  if (!isLinked) return items.unlinkItem(kind, courseId, itemId);
  if (!(await items.linkItem(kind, courseId, itemId))) {
    throw notFound(COURSE_RESPONSES.itemNotFound);
  }
}
