// Rules of a course: its errors, the order of its modes and what publishing needs.
import { COURSE_MODES, ERROR_CODES, HTTP_STATUS, type CourseStatus } from "@/constants/enum";
import type { CourseModeRow } from "@/constants/schema-course-rows";
import { AppError } from "@/lib/errors";
import { COURSE_RESPONSES } from "@/messages";

export const notFound = (message: string = COURSE_RESPONSES.notFound) =>
  new AppError(ERROR_CODES.notFound, message, HTTP_STATUS.notFound);

export const invalid = (message: string, fields?: Record<string, string>) =>
  new AppError(ERROR_CODES.validation, message, HTTP_STATUS.badRequest, fields);

/** Modes with their prices, always in the order Online, Offline, Hybrid. */
export const toModeFees = (rows: CourseModeRow[]) =>
  [...rows]
    .sort((a, b) => COURSE_MODES.indexOf(a.mode) - COURSE_MODES.indexOf(b.mode))
    .map((row) => ({
      mode: row.mode,
      feeInr: row.fee_inr,
      originalFeeInr: row.original_fee_inr,
    }));

/** What publishing looks at. */
type Publishable = {
  category: unknown;
  slug: unknown;
  upclass_checkout_url: unknown;
  is_fee_tba: unknown;
  course_modes: CourseModeRow[];
};

/** What a course must have before it can be on the website. */
const PUBLISH_FIELDS = [
  { field: "category", label: "Category", step: 1, has: (c: Publishable) => c.category !== null },
  { field: "modes", label: "Mode", step: 1, has: (c: Publishable) => c.course_modes.length > 0 },
  {
    field: "fees",
    label: "Fee",
    step: 2,
    has: (c: Publishable) =>
      Boolean(c.is_fee_tba) ||
      (c.course_modes.length > 0 && c.course_modes.every((row) => row.fee_inr !== null)),
  },
  {
    field: "checkoutUrl",
    label: "Upclass checkout URL",
    step: 2,
    has: (c: Publishable) => c.is_fee_tba || c.upclass_checkout_url !== null,
  },
  { field: "slug", label: "URL slug", step: 4, has: (c: Publishable) => c.slug !== null },
];

export type Missing = { field: string; label: string; step: number };

export const findMissing = (course: Publishable): Missing[] =>
  PUBLISH_FIELDS.filter(({ has }) => !has(course)).map(({ field, label, step }) => ({
    field,
    label,
    step,
  }));

/** Published and upcoming courses are on the website. */
export const isLive = (status?: CourseStatus) => status === "PUBLISHED" || status === "UPCOMING";

export function incomplete(missing: Missing[]): AppError {
  const message = COURSE_RESPONSES.incomplete(missing.map(({ label }) => label));
  return invalid(message, Object.fromEntries(missing.map(({ field, label }) => [field, label])));
}
