// Banner schemas. Kept apart from schema.ts, which is at the file size limit.
import { z } from "zod";
import { BANNER_LIMITS } from "@/constants";
import { BANNER_PLACEMENTS, BANNER_STATUSES } from "@/constants/enum";
import { REDIRECT_URL } from "@/constants/regex";
import { listQueryShape } from "@/constants/schema";
import { toLocalDate } from "@/lib/date";
import { VALIDATION_MESSAGES } from "@/messages";

const emptyToNull = (value: unknown) => (value === "" || value === undefined ? null : value);
// A form sends text, so "false" must not count as true.
const flag = z.preprocess((value) => value === true || value === "true", z.boolean());
const optionalDate = z.preprocess(emptyToNull, z.iso.date().nullable());

/** Add and edit drawer, and the fields of its request. */
export const bannerFieldsSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, VALIDATION_MESSAGES.bannerName)
      .max(BANNER_LIMITS.name, VALIDATION_MESSAGES.bannerName),
    placement: z.enum(BANNER_PLACEMENTS),
    redirectUrl: z.preprocess(
      emptyToNull,
      z
        .string()
        .trim()
        .max(BANNER_LIMITS.redirectUrl, VALIDATION_MESSAGES.redirectUrl)
        .regex(REDIRECT_URL, VALIDATION_MESSAGES.redirectUrl)
        .nullable(),
    ),
    startsOn: optionalDate,
    endsOn: optionalDate,
    isActive: flag,
    replaceActive: flag,
    removeDesktopImage: flag,
    removeMobileImage: flag,
  })
  .refine(({ startsOn, endsOn }) => !startsOn || !endsOn || endsOn >= startsOn, {
    path: ["endsOn"],
    error: VALIDATION_MESSAGES.endBeforeStart,
  })
  .refine(({ isActive, endsOn }) => !isActive || !endsOn || endsOn >= toLocalDate(new Date()), {
    path: ["endsOn"],
    error: VALIDATION_MESSAGES.endPassed,
  });
export type BannerFields = z.infer<typeof bannerFieldsSchema>;

/** The ON switch of a row. */
export const bannerStatusSchema = z.object({ isActive: z.boolean(), replaceActive: z.boolean() });

/** URL filters of the list; a bad value falls back to its default. */
export const bannerListQuerySchema = z.object({
  ...listQueryShape,
  placement: z.enum(BANNER_PLACEMENTS).optional().catch(undefined),
  status: z.enum(BANNER_STATUSES).optional().catch(undefined),
});
export type BannerListQuery = z.infer<typeof bannerListQuerySchema>;

const assetSchema = z.object({ id: z.uuid(), storage_path: z.string() }).nullable();

export const bannerRowSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  placement: z.enum(BANNER_PLACEMENTS),
  redirect_url: z.string().nullable(),
  starts_on: z.string().nullable(),
  ends_on: z.string().nullable(),
  is_active: z.boolean(),
  is_draft: z.boolean(),
  desktop: assetSchema,
  mobile: assetSchema,
});
export type BannerRow = z.infer<typeof bannerRowSchema>;

export const bannerCountRowSchema = z.object({
  placement: z.enum(BANNER_PLACEMENTS),
  status: z.enum(BANNER_STATUSES),
  total: z.coerce.number(),
});
export type BannerCountRow = z.infer<typeof bannerCountRowSchema>;

export const savedBannerSchema = z.object({ id: z.uuid(), removed_paths: z.array(z.string()) });
export const deletedBannersSchema = z.object({
  removed: z.number(),
  removed_paths: z.array(z.string()),
});

/** A banner as the screens see it. */
export type Banner = {
  id: string;
  name: string;
  placement: (typeof BANNER_PLACEMENTS)[number];
  status: (typeof BANNER_STATUSES)[number];
  redirectUrl: string | null;
  /** The redirect URL as a full address on the website. */
  previewUrl: string | null;
  startsOn: string | null;
  endsOn: string | null;
  isActive: boolean;
  desktopUrl: string | null;
  mobileUrl: string | null;
};
