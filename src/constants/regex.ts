// With ".ts": `scripts/create-admin.mjs` loads this file in plain Node, which needs it.
import { DIAL_CODE } from "./index.ts";
import { WHATSAPP_URL } from "./paths.ts";

// Every regular expression, and the small text helpers built on them.

/**
 * Characters a new password must contain. Matches Supabase's
 * "lower_upper_letters_digits_symbols" requirement, so both accept the same passwords.
 */
export const PASSWORD_RULES = {
  lowercase: /[a-z]/,
  uppercase: /[A-Z]/,
  digit: /[0-9]/,
  special: /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/,
} as const;

/** Splits a name into words. */
export const WHITESPACE_RUN = /\s+/;

/** A lead's mobile number as it is stored. */
export const STORED_PHONE = /^\+91[0-9]{10}$/;

/** Spaces and dashes people type inside phone numbers. */
export const PHONE_SEPARATORS = /[\s-]+/g;

/** Text that is only a phone number, possibly partial. */
export const PHONE_LIKE = /^\+?[0-9\s-]+$/;

/** Characters with a special meaning in a LIKE pattern. */
const LIKE_SPECIAL = /[\\%_]/g;

/** PostgREST reads "*" as a wildcard and offers no escape for it. */
const LIKE_UNSUPPORTED = /\*/g;

/** A spreadsheet treats a cell starting like this as a formula. */
export const CSV_FORMULA_START = /^[=+\-@\t\r]/;

/** Characters that force a CSV cell to be quoted. */
export const CSV_NEEDS_QUOTES = /[",\r\n]/;

export const DOUBLE_QUOTES = /"/g;

/** Any space, including the narrow ones date formatting emits. */
export const ANY_SPACE = /\s/g;

/** Characters to escape inside a quoted value of a database filter. */
export const FILTER_QUOTED_SPECIAL = /[\\"]/g;

/** A "contains" pattern that treats what was typed literally; null when nothing was typed. */
export function toLikePattern(text: string): string | null {
  const literal = text.replace(LIKE_UNSUPPORTED, "").replace(LIKE_SPECIAL, "\\$&").toLowerCase();
  return literal ? `%${literal}%` : null;
}

/** "+919958120734" as "+91 99581 20734". */
export function formatPhone(phone: string): string {
  const digits = phone.slice(DIAL_CODE.length);
  return `${DIAL_CODE} ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

/** The ten digits people type, without the country code. */
export const localDigits = (phone: string) => phone.slice(DIAL_CODE.length);

/** Link that opens a WhatsApp chat with a stored number. */
export const whatsappHref = (phone: string) => `${WHATSAPP_URL}${phone.slice(1)}`;

/** Where a banner may lead: a secure web address, a path on this site or a page anchor. */
export const REDIRECT_URL = /^(https:\/\/[^\s]+|\/(?!\/)[^\s]*|#[^\s]+)$/;

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_PATH = /^\/(?:shorts|embed|live)\/([^/]+)\/?$/;
const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"]);
const ISO_DURATION = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/;
const HAS_SCHEME = /^[a-z]+:\/\//i;

/** The 11 character video id of a YouTube link, or null when it is not one. */
export function parseYouTubeId(link: string): string | null {
  const address = link.trim();
  const full = HAS_SCHEME.test(address) ? address : `https://${address}`;
  if (!URL.canParse(full)) return null;
  const { protocol, hostname, pathname, searchParams } = new URL(full);
  if (!["https:", "http:"].includes(protocol) || !YOUTUBE_HOSTS.has(hostname)) return null;
  const fromPath = pathname === "/watch" ? searchParams.get("v") : YOUTUBE_PATH.exec(pathname)?.[1];
  const id = hostname === "youtu.be" ? pathname.slice(1) : fromPath;
  return id && YOUTUBE_ID.test(id) ? id : null;
}

/** YouTube's "PT1H2M3S" as "1:02:03"; null for anything else. */
export function formatDuration(iso: string): string | null {
  const match = ISO_DURATION.exec(iso);
  if (!match) return null;
  const [days, hours, minutes, seconds] = match.slice(1).map((part) => Number(part ?? 0));
  const allHours = days * 24 + hours;
  const tail = String(seconds).padStart(2, "0");
  if (!allHours) return `${minutes}:${tail}`;
  return `${allHours}:${String(minutes).padStart(2, "0")}:${tail}`;
}

/** A storage name this app generated for a gallery upload. */
export const UPLOAD_NAME = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(png|jpg|webp|pdf)$/;

/** A course address: lowercase words joined by hyphens. */
export const COURSE_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const NOT_SLUG_RUN = /[^a-z0-9]+/g;
const EDGE_HYPHENS = /^-+|-+$/g;
const CLOCK = /^(?:(\d{1,2}):)?([0-5]?\d):([0-5]\d)$/;

/** "Core to Current Affairs (C2CA)" as "core-to-current-affairs-c2ca"; "" when nothing fits. */
export const toSlug = (text: string, maxLength: number) =>
  text.toLowerCase().replace(NOT_SLUG_RUN, "-").slice(0, maxLength).replace(EDGE_HYPHENS, "");

/** "24:15" or "02:47:24" as seconds; null for anything else. */
export function parseClock(text: string): number | null {
  const match = CLOCK.exec(text);
  if (!match) return null;
  const [hours, minutes, seconds] = match.slice(1).map((part) => Number(part ?? 0));
  return hours * 3600 + minutes * 60 + seconds;
}

/** Seconds as "24:15" or "2:47:24". */
export function formatClock(total: number): string {
  const [hours, minutes] = [Math.floor(total / 3600), Math.floor((total % 3600) / 60)];
  const tail = `${String(minutes).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  return hours ? `${hours}:${tail}` : tail;
}
