// Small helpers shared by every module. Pure, so the server and the browser can both use them.
import type { FieldValues, Path as FieldPath, UseFormSetError } from "react-hook-form";
import { COURSE_MODE_LABELS, type CourseMode } from "@/constants/enum";
import { API_PREFIX, DASHBOARD_PATH } from "@/constants/paths";
import {
  CSV_FORMULA_START,
  CSV_NEEDS_QUOTES,
  DOUBLE_QUOTES,
  STORED_PHONE,
  WHITESPACE_RUN,
} from "@/constants/regex";
import type { ApiFieldErrors } from "@/types";

/** Excel needs this mark to read a CSV file as UTF-8. */
const BYTE_ORDER_MARK = "\uFEFF";
const BASE_URL = "http://internal.invalid";

function toCsvCell(value: string): string {
  // Blocks formula injection. A stored phone starts with "+" but cannot be a formula.
  const isFormula = CSV_FORMULA_START.test(value) && !STORED_PHONE.test(value);
  const safe = isFormula ? `'${value}` : value;
  return CSV_NEEDS_QUOTES.test(safe) ? `"${safe.replace(DOUBLE_QUOTES, '""')}"` : safe;
}

/** A CSV file that Excel opens correctly, for any module's export. */
export function toCsv(headings: readonly string[], rows: string[][]): string {
  const lines = [headings, ...rows].map((cells) => cells.map(toCsvCell).join(","));
  return BYTE_ORDER_MARK + lines.join("\r\n");
}

/** Up to two capital letters for a person's avatar. */
export const initials = (name: string) =>
  name
    .split(WHITESPACE_RUN)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

/** Keeps a `next` parameter on this site, so sign-in cannot redirect elsewhere. */
export function toSafePath(next: unknown): string {
  if (typeof next !== "string" || !next.startsWith("/")) return DASHBOARD_PATH;
  const url = new URL(next, BASE_URL);
  // "/..//evil.com" resolves to the path "//evil.com", which a browser reads as another host.
  const leavesSite = url.origin !== BASE_URL || url.pathname.startsWith("//");
  if (leavesSite || url.pathname.startsWith(API_PREFIX)) return DASHBOARD_PATH;
  return `${url.pathname}${url.search}`;
}

/** Puts the API's field messages under the matching form fields. */
export function applyFieldErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  fields: ApiFieldErrors = {},
): void {
  Object.entries(fields).forEach(([name, message]) => setError(name as FieldPath<T>, { message }));
}

/** The asked page, or the last one there is when it no longer exists (after a delete, say). */
export const clampPage = (page: number, total: number, pageSize: number) =>
  Math.min(page, Math.max(1, Math.ceil(total / pageSize)));

/** The rows of a page, as a database range. */
export const pageRange = (page: number, pageSize: number) => {
  const from = (page - 1) * pageSize;
  return { from, to: from + pageSize - 1 };
};

/** A list URL; values that are empty or the default are left out. */
export function listHref(
  path: string,
  params: Record<string, unknown>,
  defaults: Record<string, unknown>,
): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== defaults[key]) search.set(key, String(value));
  });
  return search.size ? `${path}?${search}` : path;
}

const MEGABYTE = 1_048_576;

/** "1.8 MB", or "240 KB" for small files. */
export const formatFileSize = (bytes: number) =>
  bytes >= MEGABYTE
    ? `${(bytes / MEGABYTE).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/** The years a target year list offers: `past` back to `ahead` after `year`, oldest first. */
export const yearRange = (year: number, past: number, ahead: number) =>
  Array.from({ length: past + ahead + 1 }, (_, index) => year - past + index);

const RUPEES = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

/** 22000 as "₹22,000". */
export const formatRupees = (amount: number) => RUPEES.format(amount);

/** Dropdown options of a fixed list, after the option that means "none". */
export const toOptions = <Value extends string>(
  values: readonly Value[],
  labels: Record<Value, string>,
  blank: string,
) => [
  { value: "", label: blank },
  ...values.map((value) => ({ value: value as string, label: labels[value] })),
];

/** "Online, Hybrid" */
export const toModeNames = (modes: { mode: CourseMode }[]) =>
  modes.map(({ mode }) => COURSE_MODE_LABELS[mode]).join(", ");
