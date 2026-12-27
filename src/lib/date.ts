import { TIME_ZONE, TIME_ZONE_OFFSET } from "@/constants";
import { WEEKDAYS, WEEKDAY_LABELS, type Weekday } from "@/constants/enum";
import { ANY_SPACE } from "@/constants/regex";

const DAY_MS = 86_400_000;

// en-CA writes dates as YYYY-MM-DD.
const isoDay = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });
const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
});
const calendarDay = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
});

// Server and browser may use different space characters, which breaks hydration.
const plainSpaces = (text: string) => text.replace(ANY_SPACE, " ");

/** The calendar day of an instant in Indian time, as YYYY-MM-DD. */
export const toLocalDate = (instant: Date) => isoDay.format(instant);

/** The instant a YYYY-MM-DD day begins in Indian time. */
export const startOfDay = (day: string) => new Date(`${day}T00:00:00${TIME_ZONE_OFFSET}`);

/** The day `days` after (or before, when negative) a YYYY-MM-DD day. */
export const addDays = (day: string, days: number) =>
  toLocalDate(new Date(startOfDay(day).getTime() + days * DAY_MS));

/** "12 Dec 2026, 3:05 PM", for text that is kept or sent elsewhere. */
export function formatFullDateTime(iso: string): string {
  const instant = new Date(iso);
  return plainSpaces(`${calendarDay.format(instant)}, ${clock.format(instant)}`);
}

/** "Today, 9:15 AM", "Yesterday, 4:20 PM" or "12 Dec 2026, 3:05 PM". */
export function formatDateTime(iso: string, now: number): string {
  const instant = new Date(iso);
  const day = toLocalDate(instant);
  const today = toLocalDate(new Date(now));
  const names: Record<string, string> = {
    [today]: "Today",
    [addDays(today, -1)]: "Yesterday",
    [addDays(today, 1)]: "Tomorrow",
  };
  if (!names[day]) return formatFullDateTime(iso);
  return plainSpaces(`${names[day]}, ${clock.format(instant)}`);
}

// Calendar days have no time zone of their own, so they are handled as UTC.
const utcDay = (day: string) => new Date(`${day}T00:00:00Z`);
const toDay = (instant: Date) => instant.toISOString().slice(0, 10);
const dayText = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const monthText = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  month: "long",
  year: "numeric",
});

/** "27 Dec 2026" for a YYYY-MM-DD day. */
export const formatDay = (day: string) => dayText.format(utcDay(day));

const shortText = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});
const weekdayText = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short" });

/** "27 Dec" for a YYYY-MM-DD day. */
export const formatShortDay = (day: string) => shortText.format(utcDay(day));

/** "Sun" for a YYYY-MM-DD day. */
export const formatWeekday = (day: string) => weekdayText.format(utcDay(day));

/** "December 2026" for any day of that month. */
export const formatMonth = (day: string) => monthText.format(utcDay(day));

/** "6:00 PM" for "18:00". */
export const formatTime = (time: string) =>
  plainSpaces(clock.format(new Date(`1970-01-01T${time}:00${TIME_ZONE_OFFSET}`)));

/** The same date `months` later or earlier, or that month's last day when it is shorter. */
export function addMonths(day: string, months: number): string {
  const [year, month, date] = day.split("-").map(Number);
  const lastDate = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return toDay(new Date(Date.UTC(year, month - 1 + months, Math.min(date, lastDate))));
}

/** The days of a day's month, and how many cells come before the 1st in a Monday-first week. */
export function monthGrid(day: string): { blanks: number; days: string[] } {
  const [year, month] = day.split("-").map(Number);
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const blanks = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const days = Array.from({ length }, (_, index) =>
    toDay(new Date(Date.UTC(year, month - 1, index + 1))),
  );
  return { blanks, days };
}

/** The calendar year at the institute. */
export const currentYear = (now = new Date()) => Number(toLocalDate(now).slice(0, 4));

/** "7:00–10:00 AM", "10:30 AM–1:30 PM" or "9:30 AM onwards"; "" without a start. */
export function formatTimeRange(start: string | null, end: string | null): string {
  if (!start) return "";
  const from = formatTime(start);
  if (!end) return `${from} onwards`;
  const to = formatTime(end);
  const [clockPart, period] = from.split(" ");
  return `${period && to.endsWith(period) ? clockPart : from}–${to}`;
}

/** "Mon–Sat" for days in a row, otherwise "Mon, Wed, Fri". Takes them in week order. */
export function formatWeekdays(days: Weekday[]): string {
  if (!days.length) return "";
  const first = WEEKDAYS.indexOf(days[0]);
  const isRun = days.every((day, index) => WEEKDAYS.indexOf(day) === first + index);
  if (isRun && days.length > 1) {
    return `${WEEKDAY_LABELS[days[0]]}–${WEEKDAY_LABELS[days[days.length - 1]]}`;
  }
  return days.map((day) => WEEKDAY_LABELS[day]).join(", ");
}
