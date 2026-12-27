// Batch schemas and row shapes.
import { z } from "zod";
import { BATCH_LIMITS } from "@/constants";
import { BATCH_STATUSES, COURSE_MODES, LIVE_CLASS_ACCESS, WEEKDAYS } from "@/constants/enum";
import { listQueryShape } from "@/constants/schema";
import { modeRowSchema } from "@/constants/schema-course-rows";
import {
  emptyToNull,
  fee,
  hasNoRepeats,
  isFeeOrderValid,
  optionalChoice,
  optionalText,
  requiredText,
} from "@/constants/schema-fields";
import { BATCH_VALIDATION as MESSAGES } from "@/messages";

const day = z.preprocess(emptyToNull, z.iso.date(MESSAGES.date).nullable());
const time = z.preprocess(
  emptyToNull,
  z.iso.time({ precision: -1, error: MESSAGES.time }).nullable(),
);

/** The add and edit form, and the body of both requests. */
export const batchSchema = z
  .object({
    courseId: z.uuid(MESSAGES.course),
    name: requiredText(BATCH_LIMITS.name, MESSAGES.name),
    startDate: day,
    classDays: z.array(z.enum(WEEKDAYS)).refine(hasNoRepeats, MESSAGES.days),
    classStartTime: time,
    classEndTime: time,
    mode: z.enum(COURSE_MODES, MESSAGES.mode),
    feeInr: fee,
    originalFeeInr: fee,
    venue: optionalText(BATCH_LIMITS.venue),
    liveClassAccess: optionalChoice(LIVE_CLASS_ACCESS),
    status: z.enum(BATCH_STATUSES),
    isVisible: z.boolean(),
    showOnUpcoming: z.boolean(),
  })
  .refine(isFeeOrderValid, { path: ["originalFeeInr"], error: MESSAGES.originalFee })
  // "HH:mm" text sorts the same way as the times do.
  .refine((batch) => !batch.classEndTime || batch.classStartTime !== null, {
    path: ["classStartTime"],
    error: MESSAGES.startTime,
  })
  .refine(({ classStartTime: from, classEndTime: to }) => !from || !to || to > from, {
    path: ["classEndTime"],
    error: MESSAGES.endTime,
  })
  .refine((batch) => batch.mode === "ONLINE" || batch.venue !== null, {
    path: ["venue"],
    error: MESSAGES.venue,
  });
export type BatchInput = z.infer<typeof batchSchema>;

/** The status menu of the list. */
export const batchStatusSchema = z.object({ status: z.enum(BATCH_STATUSES) });

/** URL filters of the list; a bad value falls back to its default. `month` 0 means TBA. */
export const batchListQuerySchema = z.object({
  ...listQueryShape,
  status: z.enum(BATCH_STATUSES).optional().catch(undefined),
  courseId: z.uuid().optional().catch(undefined),
  mode: z.enum(COURSE_MODES).optional().catch(undefined),
  month: z.coerce.number().int().min(0).max(12).optional().catch(undefined),
});
export type BatchListQuery = z.infer<typeof batchListQuerySchema>;

export const batchRowSchema = z.object({
  id: z.uuid(),
  course_id: z.uuid().nullable(),
  course_name: z.string().nullable(),
  name: z.string(),
  start_date: z.string().nullable(),
  class_days: z.array(z.enum(WEEKDAYS)),
  class_start_time: z.string().nullable(),
  class_end_time: z.string().nullable(),
  mode: z.enum(COURSE_MODES),
  fee_inr: z.number().nullable(),
  original_fee_inr: z.number().nullable(),
  venue: z.string().nullable(),
  live_class_access: z.enum(LIVE_CLASS_ACCESS).nullable(),
  status: z.enum(BATCH_STATUSES),
  is_visible: z.boolean(),
  show_on_upcoming: z.boolean(),
});
export type BatchRow = z.infer<typeof batchRowSchema>;

export const batchCountRowSchema = z.object({
  status: z.enum(BATCH_STATUSES),
  total: z.coerce.number(),
});
export type BatchCountRow = z.infer<typeof batchCountRowSchema>;

/** What a batch takes from its course. */
export const courseTermsRowSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  duration_label: z.string().nullable(),
  allow_instalments: z.boolean(),
  is_fee_tba: z.boolean(),
  course_modes: z.array(modeRowSchema),
});
export type CourseTermsRow = z.infer<typeof courseTermsRowSchema>;
