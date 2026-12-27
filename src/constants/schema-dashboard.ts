// Dashboard schemas and row shapes.
import { z } from "zod";
import { TREND_RANGES } from "@/constants/enum";

const day = z.iso.date().optional().catch(undefined);

/** The trend range in the page URL; a bad value falls back to its default. */
export const trendQuerySchema = z.object({
  range: z.enum(TREND_RANGES).catch("7d"),
  from: day,
  to: day,
});
export type TrendQuery = z.infer<typeof trendQuerySchema>;

export const dayCountRowSchema = z.object({ day: z.string(), total: z.coerce.number() });
export type DayCount = z.infer<typeof dayCountRowSchema>;

export const courseCountRowSchema = z.object({
  course_id: z.uuid(),
  name: z.string(),
  total: z.coerce.number(),
});
export type CourseCountRow = z.infer<typeof courseCountRowSchema>;
