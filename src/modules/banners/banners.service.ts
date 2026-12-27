import { BANNER_BUCKET } from "@/constants";
import {
  BANNER_PLACEMENTS,
  ERROR_CODES,
  HTTP_STATUS,
  type BannerPlacement,
  type BannerStatus,
} from "@/constants/enum";
import { toLikePattern } from "@/constants/regex";
import type { Banner, BannerFields, BannerListQuery, BannerRow } from "@/constants/schema-banners";
import { formatDay, toLocalDate } from "@/lib/date";
import { readPublicEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { clampPage, pageRange } from "@/lib/utils";
import { BANNER_RESPONSES, VALIDATION_MESSAGES } from "@/messages";
import * as media from "@/modules/media/media.service";
import * as repository from "./banners.repository";

export type BannerCounts = Record<BannerPlacement | "ALL" | "DRAFT", number>;

export type BannerPage = {
  banners: Banner[];
  counts: BannerCounts;
  total: number;
  page: number;
  pageSize: number;
};

/** The two files a form may carry, and the fields their errors belong to. */
export type BannerFiles = { desktopImage?: File; mobileImage?: File };

const missing = () =>
  new AppError(ERROR_CODES.notFound, BANNER_RESPONSES.notFound, HTTP_STATUS.notFound);

/** The same order of rules as `banner_counts`: draft, off or ended, not started, live. */
function toStatus(row: BannerRow, today: string): BannerStatus {
  if (row.is_draft) return "DRAFT";
  if (!row.is_active || (row.ends_on && row.ends_on < today)) return "INACTIVE";
  return row.starts_on && row.starts_on > today ? "SCHEDULED" : "ACTIVE";
}

const imageUrl = (asset: BannerRow["desktop"]) =>
  asset ? media.fileUrl(BANNER_BUCKET, asset.storage_path) : null;

// A path or "#anchor" is relative to the website; a full address stays as it is.
const toSiteUrl = (url: string) => new URL(url, readPublicEnv().NEXT_PUBLIC_SITE_URL).href;

function toBanner(row: BannerRow, today: string): Banner {
  return {
    id: row.id,
    name: row.name,
    placement: row.placement,
    status: toStatus(row, today),
    redirectUrl: row.redirect_url,
    previewUrl: row.redirect_url ? toSiteUrl(row.redirect_url) : null,
    startsOn: row.starts_on,
    endsOn: row.ends_on,
    isActive: row.is_active,
    desktopUrl: imageUrl(row.desktop),
    mobileUrl: imageUrl(row.mobile),
  };
}

/** One page of the list with the counts for its tabs. */
export async function listBanners(query: BannerListQuery, now = new Date()): Promise<BannerPage> {
  const today = toLocalDate(now);
  const pattern = toLikePattern(query.q);
  const { pageSize } = query;
  const placement = query.placement ?? null;
  const status = query.status ?? null;
  const filters = { pattern, placement, status, today };
  const [rows, requested] = await Promise.all([
    repository.countBanners(pattern, today),
    repository.findBanners(filters, pageRange(query.page, pageSize)),
  ]);
  const counts = { ALL: 0, DRAFT: 0 } as BannerCounts;
  BANNER_PLACEMENTS.forEach((name) => (counts[name] = 0));
  let total = 0;
  for (const row of rows) {
    counts.ALL += row.total;
    counts[row.placement] += row.total;
    if (row.status === "DRAFT") counts.DRAFT += row.total;
    const isListed =
      (!placement || row.placement === placement) && (!status || row.status === status);
    if (isListed) total += row.total;
  }
  const page = clampPage(query.page, total, pageSize);
  const isRequested = page === query.page || !total;
  const shown = isRequested
    ? requested
    : await repository.findBanners(filters, pageRange(page, pageSize));
  return { banners: shown.map((row) => toBanner(row, today)), counts, total, page, pageSize };
}

/** Home page banners that are live or still to come, by start date. */
export async function listHeroSchedule(today: string) {
  const range = { startsOn: null, endsOn: null, excludeId: null, today };
  const rows = await repository.findHeroClashes(range);
  return rows.map((row) => ({ name: row.name, startsOn: row.starts_on, endsOn: row.ends_on }));
}

/** What a save is about to write, before any file is uploaded. */
type Draft = Omit<repository.BannerColumns, "desktop_asset_id" | "mobile_asset_id">;
type Save = {
  id: string | null;
  draft: Draft;
  current: { desktop: string | null; mobile: string | null };
  files: BannerFiles;
  replace: boolean;
  adminId: string;
  now: Date;
};

/** A published banner needs both images; the error goes to the missing one. */
function requireImages({ draft, current, files }: Save): void {
  if (draft.is_draft) return;
  const has = {
    desktopImage: Boolean(files.desktopImage ?? current.desktop),
    mobileImage: Boolean(files.mobileImage ?? current.mobile),
  };
  const fields = Object.fromEntries(
    Object.entries(has)
      .filter(([, isThere]) => !isThere)
      .map(([field]) => [field, VALIDATION_MESSAGES.imageRequired]),
  );
  if (!Object.keys(fields).length) return;
  const message = BANNER_RESPONSES.addImages;
  throw new AppError(ERROR_CODES.validation, message, HTTP_STATUS.badRequest, fields);
}

/**
 * The home page rule: one live Hero banner per date. Returns the banners to pause, or asks
 * the admin to confirm first.
 */
async function findReplaced({ id, draft, replace, now }: Save): Promise<string[]> {
  if (draft.placement !== "HERO" || !draft.is_active || draft.is_draft) return [];
  const today = toLocalDate(now);
  const range = { startsOn: draft.starts_on, endsOn: draft.ends_on, excludeId: id, today };
  const clashes = await repository.findHeroClashes(range);
  if (!clashes.length) return [];
  if (replace) return clashes.map((row) => row.id);
  let message = BANNER_RESPONSES.heroConflict(clashes.map((row) => row.name));
  // Pausing is immediate, so a banner that starts later leaves the page empty until then.
  const isOnNow = clashes.some((row) => !row.starts_on || row.starts_on <= today);
  if (isOnNow && draft.starts_on && draft.starts_on > today) {
    message += ` ${BANNER_RESPONSES.heroGap(formatDay(draft.starts_on))}`;
  }
  throw new AppError(ERROR_CODES.conflict, message, HTTP_STATUS.conflict);
}

async function checkFiles({ desktopImage, mobileImage }: BannerFiles) {
  return {
    desktop: desktopImage && (await media.checkImage(desktopImage, "desktopImage")),
    mobile: mobileImage && (await media.checkImage(mobileImage, "mobileImage")),
  };
}

/** Validates everything first, then uploads, then writes; uploads are undone if writing fails. */
async function save(change: Save): Promise<void> {
  requireImages(change);
  const images = await checkFiles(change.files);
  const pauseIds = await findReplaced(change);
  const uploaded: string[] = [];
  const upload = async (image: media.CheckedImage) => {
    const assetId = await media.storeImage(BANNER_BUCKET, image, change.adminId);
    uploaded.push(assetId);
    return assetId;
  };
  try {
    const columns = {
      ...change.draft,
      desktop_asset_id: images.desktop ? await upload(images.desktop) : change.current.desktop,
      mobile_asset_id: images.mobile ? await upload(images.mobile) : change.current.mobile,
    };
    const options = { adminId: change.adminId, pauseIds, today: toLocalDate(change.now) };
    const result = await repository.saveBanner(change.id, columns, options);
    if (result === null) throw missing();
    if (result === "taken") {
      const message = BANNER_RESPONSES.heroChanged;
      throw new AppError(ERROR_CODES.validation, message, HTTP_STATUS.conflict);
    }
    await media.removeStoredFiles(BANNER_BUCKET, result.removedPaths);
  } catch (error) {
    await media.discardImages(BANNER_BUCKET, uploaded);
    throw error;
  }
}

const toDraft = (input: BannerFields, isDraft: boolean): Draft => ({
  name: input.name,
  placement: input.placement,
  redirect_url: input.redirectUrl,
  starts_on: input.startsOn,
  ends_on: input.endsOn,
  is_active: input.isActive,
  is_draft: isDraft,
});

/** A start date that is new or changed cannot be in the past; a saved one may stay. */
function requireFutureStart(startsOn: string | null, saved: string | null, now: Date): void {
  if (!startsOn || startsOn === saved || startsOn >= toLocalDate(now)) return;
  const message = VALIDATION_MESSAGES.startPassed;
  const fields = { startsOn: message };
  throw new AppError(ERROR_CODES.validation, message, HTTP_STATUS.badRequest, fields);
}

/** A new banner saved as off is a draft. */
export async function createBanner(
  input: BannerFields,
  files: BannerFiles,
  adminId: string,
  now = new Date(),
): Promise<void> {
  requireFutureStart(input.startsOn, null, now);
  const draft = toDraft(input, !input.isActive);
  const current = { desktop: null, mobile: null };
  const replace = input.replaceActive;
  await save({ id: null, draft, current, files, replace, adminId, now });
}

async function findRow(id: string): Promise<BannerRow> {
  const [row] = await repository.findBannersByIds([id]);
  if (!row) throw missing();
  return row;
}

/** Saves the edit drawer. A draft stays one until it is switched on. */
export async function updateBanner(
  id: string,
  input: BannerFields,
  files: BannerFiles,
  adminId: string,
  now = new Date(),
): Promise<void> {
  const row = await findRow(id);
  requireFutureStart(input.startsOn, row.starts_on, now);
  const draft = toDraft(input, row.is_draft && !input.isActive);
  const current = {
    desktop: input.removeDesktopImage ? null : (row.desktop?.id ?? null),
    mobile: input.removeMobileImage ? null : (row.mobile?.id ?? null),
  };
  await save({ id, draft, current, files, replace: input.replaceActive, adminId, now });
}

const toCurrent = (row: BannerRow) => ({
  desktop: row.desktop?.id ?? null,
  mobile: row.mobile?.id ?? null,
});

const fromRow = (row: BannerRow): Draft => ({
  name: row.name,
  placement: row.placement,
  redirect_url: row.redirect_url,
  starts_on: row.starts_on,
  ends_on: row.ends_on,
  is_active: row.is_active,
  is_draft: row.is_draft,
});

/** The ON switch: pauses, or publishes under the same rules as the drawer. */
export async function setBannerActive(
  id: string,
  change: { isActive: boolean; replaceActive: boolean },
  adminId: string,
  now = new Date(),
): Promise<void> {
  if (!change.isActive) {
    if (!(await repository.pauseBanner(id, adminId))) throw missing();
    return;
  }
  const row = await findRow(id);
  if (row.ends_on && row.ends_on < toLocalDate(now)) {
    const message = BANNER_RESPONSES.endPassed;
    throw new AppError(ERROR_CODES.validation, message, HTTP_STATUS.badRequest);
  }
  const draft = { ...fromRow(row), is_active: true, is_draft: false };
  const replace = change.replaceActive;
  await save({ id, draft, current: toCurrent(row), files: {}, replace, adminId, now });
}

/** A copy that shows the same images and starts as a draft. */
export async function duplicateBanner(id: string, adminId: string, now = new Date()) {
  const row = await findRow(id);
  const name = `Copy of ${row.name}`.slice(0, 160);
  const draft = { ...fromRow(row), name, is_active: false, is_draft: true };
  const current = toCurrent(row);
  await save({ id: null, draft, current, files: {}, replace: false, adminId, now });
}

/** Deletes banners and the images only they used. */
export async function removeBanners(ids: string[]): Promise<number> {
  const { removed, removedPaths } = await repository.deleteBanners(ids);
  if (!removed) throw missing();
  await media.removeStoredFiles(BANNER_BUCKET, removedPaths);
  return removed;
}
