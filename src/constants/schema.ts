import { z } from "zod";
import {
  BULK_MAX_IDS,
  DEFAULT_PAGE_SIZE,
  DIAL_CODE,
  DROPDOWN_PAGE_SIZE,
  FIRST_PAGE_NUMBER,
  LEAD_LIMITS,
  MAX_PAGE_SIZE,
  MIN_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  PASSWORD_LENGTH,
  SEARCH_MAX_LENGTH,
} from "@/constants";
import {
  ADMIN_ROLES,
  DATE_RANGES,
  FOLLOW_UP_CHANNELS,
  LEAD_STATUSES,
  type FollowUpChannel,
  type LeadStatus,
} from "@/constants/enum";
import { PASSWORD_RULES, PHONE_SEPARATORS, STORED_PHONE } from "@/constants/regex";
import { VALIDATION_MESSAGES } from "@/messages";

/** Query schema shared by every paginated list endpoint. */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(FIRST_PAGE_NUMBER).default(FIRST_PAGE_NUMBER),
  pageSize: z.coerce
    .number()
    .int()
    .min(MIN_PAGE_SIZE)
    .max(MAX_PAGE_SIZE)
    .default(DEFAULT_PAGE_SIZE),
});

/** Validated input for a paginated list request. */
export type PaginationInput = z.infer<typeof paginationSchema>;

/** Response schema for the health probe. */
export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  time: z.string().datetime(),
});

/** Response type for the health probe. */
export type HealthResponse = z.infer<typeof healthResponseSchema>;

const emailSchema = z.string().trim().toLowerCase().pipe(z.email(VALIDATION_MESSAGES.email));

const requiredPasswordSchema = z
  .string()
  .min(1, VALIDATION_MESSAGES.passwordRequired)
  .max(PASSWORD_LENGTH.max, VALIDATION_MESSAGES.passwordLong);

const newPasswordSchema = z
  .string()
  .min(PASSWORD_LENGTH.min, VALIDATION_MESSAGES.passwordShort)
  .max(PASSWORD_LENGTH.max, VALIDATION_MESSAGES.passwordLong)
  .regex(PASSWORD_RULES.lowercase, VALIDATION_MESSAGES.passwordLowercase)
  .regex(PASSWORD_RULES.uppercase, VALIDATION_MESSAGES.passwordUppercase)
  .regex(PASSWORD_RULES.digit, VALIDATION_MESSAGES.passwordDigit)
  .regex(PASSWORD_RULES.special, VALIDATION_MESSAGES.passwordSpecial);

const passwordsMatch = (value: { password: string; confirmPassword: string }) =>
  value.password === value.confirmPassword;

const mismatch = { message: VALIDATION_MESSAGES.passwordMismatch, path: ["confirmPassword"] };

/** Sign-in form and request body. */
export const loginSchema = z.object({ email: emailSchema, password: requiredPasswordSchema });
export type LoginInput = z.infer<typeof loginSchema>;

/** Forgot-password form and request body. */
export const forgotPasswordSchema = z.object({ email: emailSchema });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

const newPasswordFields = z.object({ password: newPasswordSchema, confirmPassword: z.string() });

/** Reset-password form. */
export const resetFormSchema = newPasswordFields.refine(passwordsMatch, mismatch);
export type ResetFormInput = z.infer<typeof resetFormSchema>;

/** Reset-password request body: the form plus the token from the mail. */
export const resetPasswordSchema = newPasswordFields
  .extend({ tokenHash: z.string().min(1) })
  .refine(passwordsMatch, mismatch);
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

/** Change-password form and request body. */
export const changePasswordSchema = newPasswordFields
  .extend({ currentPassword: requiredPasswordSchema })
  .refine(passwordsMatch, mismatch)
  .refine((value) => value.password !== value.currentPassword, {
    message: VALIDATION_MESSAGES.passwordUnchanged,
    path: ["password"],
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/** Row read from `admin_profiles`, checked because generated DB types do not exist yet. */
export const adminProfileRowSchema = z.object({
  full_name: z.string(),
  role: z.enum(ADMIN_ROLES),
  is_active: z.boolean(),
});
export type AdminProfileRow = z.infer<typeof adminProfileRowSchema>;

/** The signed-in admin as the app sees them. */
export const sessionAdminSchema = z.object({
  id: z.string(),
  email: z.string(),
  fullName: z.string(),
  role: z.enum(ADMIN_ROLES),
});
export type SessionAdmin = z.infer<typeof sessionAdminSchema>;

const optionalUuid = z.uuid().optional().catch(undefined);
const optionalDate = z.iso.date().optional().catch(undefined);
const searchText = z.string().trim().max(SEARCH_MAX_LENGTH).default("").catch("");

/** Page, page size and search of any list screen, read from its URL. */
export const listQueryShape = {
  page: z.coerce.number().int().min(FIRST_PAGE_NUMBER).catch(FIRST_PAGE_NUMBER),
  pageSize: z.coerce
    .number()
    .refine((size) => (PAGE_SIZE_OPTIONS as readonly number[]).includes(size))
    .catch(DEFAULT_PAGE_SIZE),
  q: searchText,
};

/** Filters of the leads list, read from the page URL; bad values fall back to defaults. */
export const leadListQuerySchema = z.object({
  ...listQueryShape,
  status: z.enum(LEAD_STATUSES).optional().catch(undefined),
  course: optionalUuid,
  range: z.enum(DATE_RANGES).catch("30d"),
  from: optionalDate,
  to: optionalDate,
});
export type LeadListQuery = z.infer<typeof leadListQuerySchema>;

/** Query of a dropdown filled from the API. */
export const optionsQuerySchema = paginationSchema.extend({
  q: searchText,
  pageSize: z.coerce
    .number()
    .int()
    .min(MIN_PAGE_SIZE)
    .max(DROPDOWN_PAGE_SIZE)
    .default(DROPDOWN_PAGE_SIZE),
});
export type OptionsQuery = z.infer<typeof optionsQuerySchema>;

const emptyToNull = (value: unknown) => (value === "" ? null : value);

const phoneSchema = z
  .string()
  .transform((value) => value.replace(PHONE_SEPARATORS, ""))
  .transform((value) => (value.startsWith(DIAL_CODE) ? value : `${DIAL_CODE}${value}`))
  .pipe(z.string().regex(STORED_PHONE, VALIDATION_MESSAGES.phone));

/** Edit form of a lead's basic details, and its request body. */
export const leadDetailsSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(LEAD_LIMITS.name.min, VALIDATION_MESSAGES.name)
    .max(LEAD_LIMITS.name.max, VALIDATION_MESSAGES.name),
  phone: phoneSchema,
  email: z.preprocess(
    emptyToNull,
    z.email(VALIDATION_MESSAGES.email).max(LEAD_LIMITS.email.max).nullable(),
  ),
  courseId: z.preprocess(emptyToNull, z.uuid().nullable()),
  targetYear: z.preprocess(
    emptyToNull,
    z.coerce
      .number(VALIDATION_MESSAGES.targetYear)
      .int(VALIDATION_MESSAGES.targetYear)
      .min(LEAD_LIMITS.targetYear.min, VALIDATION_MESSAGES.targetYear)
      .max(LEAD_LIMITS.targetYear.max, VALIDATION_MESSAGES.targetYear)
      .nullable(),
  ),
});
export type LeadDetailsInput = z.infer<typeof leadDetailsSchema>;

/** Internal note form and request body. */
export const leadNoteSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, VALIDATION_MESSAGES.noteRequired)
    .max(LEAD_LIMITS.note.max, VALIDATION_MESSAGES.noteLong),
});
export type LeadNoteInput = z.infer<typeof leadNoteSchema>;

/** Schedule follow-up form and request body; date and time are Indian time. */
export const followUpSchema = z.object({
  date: z.iso.date(VALIDATION_MESSAGES.dateRequired),
  time: z.iso.time({ precision: -1, error: VALIDATION_MESSAGES.timeRequired }),
  channel: z.enum(FOLLOW_UP_CHANNELS),
  note: z.string().trim().max(LEAD_LIMITS.followUpNote.max, VALIDATION_MESSAGES.noteLong),
});
export type FollowUpInput = z.infer<typeof followUpSchema>;

const idList = z.array(z.uuid()).min(1).max(BULK_MAX_IDS);

/** Bulk status change and bulk delete bodies; one row is a list of one. */
export const bulkStatusSchema = z.object({ ids: idList, status: z.enum(LEAD_STATUSES) });
export const bulkIdsSchema = z.object({ ids: idList });

/** `?ids=a,b,c` of the CSV export. */
export const exportQuerySchema = z.object({
  ids: z
    .string()
    .transform((value) => value.split(","))
    .pipe(idList)
    .optional(),
});

const noteRowSchema = z.object({
  id: z.string(),
  body: z.string(),
  author_id: z.string().nullable(),
  created_at: z.string(),
});

/** Row of `leads`, checked because generated DB types do not exist yet. */
export const leadRowSchema = z.object({
  id: z.string(),
  full_name: z.string(),
  phone: z.string(),
  email: z.string().nullable(),
  course_id: z.string().nullable(),
  course_interest_label: z.string().nullable(),
  target_year: z.number().nullable(),
  message: z.string().nullable(),
  status: z.enum(LEAD_STATUSES),
  notes: z.array(noteRowSchema),
  follow_up_at: z.string().nullable(),
  follow_up_channel: z.enum(FOLLOW_UP_CHANNELS).nullable(),
  follow_up_note: z.string().nullable(),
  received_at: z.string(),
});
export type LeadRow = z.infer<typeof leadRowSchema>;

export const statusCountRowSchema = z.object({ status: z.enum(LEAD_STATUSES), total: z.number() });
export type StatusCountRow = z.infer<typeof statusCountRowSchema>;

/** Row of a course option, with the number of leads pointing at it. */
export const courseRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  leads: z.array(z.object({ count: z.number() })),
  batches: z.array(z.object({ count: z.number() })),
});
export type CourseRow = z.infer<typeof courseRowSchema>;

/** One option of the course dropdown. */
export type CourseOption = { id: string; name: string; leadCount: number; batchCount: number };

/** A lead as the list shows it. */
export type Lead = {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  courseId: string | null;
  courseName: string | null;
  targetYear: number | null;
  message: string | null;
  status: LeadStatus;
  noteCount: number;
  receivedAt: string;
};

/** A lead as the details drawer shows it. Notes are oldest first. */
export type LeadDetail = Lead & {
  notes: { id: string; body: string; authorName: string | null; createdAt: string }[];
  followUp: { at: string; channel: FollowUpChannel | null; note: string | null } | null;
};
