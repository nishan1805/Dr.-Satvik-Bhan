import type { BannerPlacement, BannerStatus } from "@/constants/enum";
import { FILTER_QUOTED_SPECIAL } from "@/constants/regex";
import {
  bannerCountRowSchema,
  bannerRowSchema,
  deletedBannersSchema,
  savedBannerSchema,
  type BannerCountRow,
  type BannerRow,
} from "@/constants/schema-banners";
import { createUntypedAdminClient } from "@/lib/supabase";

const COLUMNS =
  "id, name, placement, redirect_url, starts_on, ends_on, is_active, is_draft, " +
  "desktop:media_assets!banners_desktop_asset_id_fkey(id, storage_path), " +
  "mobile:media_assets!banners_mobile_asset_id_fkey(id, storage_path)";

/** Postgres: two live Hero banners would share a date. */
const EXCLUSION_VIOLATION = "23P01";

export type BannerFilters = {
  pattern: string | null;
  placement: BannerPlacement | null;
  status: BannerStatus | null;
  today: string;
};

/** The columns a save writes. */
export type BannerColumns = {
  name: string;
  placement: BannerPlacement;
  desktop_asset_id: string | null;
  mobile_asset_id: string | null;
  redirect_url: string | null;
  starts_on: string | null;
  ends_on: string | null;
  is_active: boolean;
  is_draft: boolean;
};

const table = () => createUntypedAdminClient().from("banners");

function fail(action: string, code: string): never {
  throw new Error(`banners ${action} failed: ${code || "no response"}`);
}

const toRows = (data: unknown[]) => data.map((row) => bannerRowSchema.parse(row));

// Each status as one database condition; the same rules as `banner_counts`.
const STATUS_FILTERS: Record<BannerStatus, (today: string) => string> = {
  DRAFT: () => "is_draft.eq.true",
  INACTIVE: (today) => `and(is_draft.eq.false,or(is_active.eq.false,ends_on.lt.${today}))`,
  SCHEDULED: (today) => `and(is_draft.eq.false,is_active.eq.true,starts_on.gt.${today})`,
  ACTIVE: (today) =>
    "and(is_draft.eq.false,is_active.eq.true," +
    `or(starts_on.is.null,starts_on.lte.${today}),or(ends_on.is.null,ends_on.gte.${today}))`,
};

/** One page of banners newest first. */
export async function findBanners(
  filters: BannerFilters,
  range: { from: number; to: number },
): Promise<BannerRow[]> {
  let query = table().select(COLUMNS);
  if (filters.pattern) {
    const value = `"${filters.pattern.replace(FILTER_QUOTED_SPECIAL, "\\$&")}"`;
    query = query.or(`name.ilike.${value},redirect_url.ilike.${value}`);
  }
  if (filters.placement) query = query.eq("placement", filters.placement);
  if (filters.status) query = query.or(STATUS_FILTERS[filters.status](filters.today));
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(range.from, range.to);
  if (error) fail("read", error.code);
  return toRows(data);
}

/** How many banners match the search, by placement and status. */
export async function countBanners(
  pattern: string | null,
  today: string,
): Promise<BannerCountRow[]> {
  const args = { p_pattern: pattern, p_today: today };
  const { data, error } = await createUntypedAdminClient().rpc("banner_counts", args);
  if (error) fail("count", error.code);
  return (data as unknown[]).map((row) => bannerCountRowSchema.parse(row));
}

/** The banners with these ids. */
export async function findBannersByIds(ids: string[]): Promise<BannerRow[]> {
  const { data, error } = await table().select(COLUMNS).in("id", ids);
  if (error) fail("read", error.code);
  return toRows(data);
}

/** Live Hero banners sharing a date with the range; an open end means no limit. */
export async function findHeroClashes(range: {
  startsOn: string | null;
  endsOn: string | null;
  excludeId: string | null;
  today: string;
}): Promise<BannerRow[]> {
  let query = table()
    .select(COLUMNS)
    .eq("placement", "HERO")
    .eq("is_active", true)
    .eq("is_draft", false)
    // An ended banner is already off the site.
    .or(`ends_on.is.null,ends_on.gte.${range.today}`);
  if (range.endsOn) query = query.or(`starts_on.is.null,starts_on.lte.${range.endsOn}`);
  if (range.startsOn) query = query.or(`ends_on.is.null,ends_on.gte.${range.startsOn}`);
  if (range.excludeId) query = query.neq("id", range.excludeId);
  const { data, error } = await query.order("starts_on").order("id");
  if (error) fail("read", error.code);
  return toRows(data);
}

/**
 * Saves a banner and pauses `pauseIds`, together. "taken" when another admin took the dates
 * in between; null when the banner no longer exists.
 */
export async function saveBanner(
  id: string | null,
  columns: BannerColumns,
  options: { adminId: string; pauseIds: string[]; today: string },
): Promise<{ removedPaths: string[] } | "taken" | null> {
  const { data, error } = await createUntypedAdminClient().rpc("save_banner", {
    p_id: id,
    p_banner: columns,
    p_admin_id: options.adminId,
    p_pause_ids: options.pauseIds,
    p_today: options.today,
  });
  if (error?.code === EXCLUSION_VIOLATION) return "taken";
  if (error) fail("save", error.code);
  return data ? { removedPaths: savedBannerSchema.parse(data).removed_paths } : null;
}

/** Switches a banner off. False when it does not exist. */
export async function pauseBanner(id: string, adminId: string): Promise<boolean> {
  const patch = { is_active: false, updated_by: adminId };
  const { data, error } = await table().update(patch).eq("id", id).select("id");
  if (error) fail("update", error.code);
  return data.length > 0;
}

/** Deletes banners; returns how many and which image files nothing uses now. */
export async function deleteBanners(
  ids: string[],
): Promise<{ removed: number; removedPaths: string[] }> {
  const client = createUntypedAdminClient();
  const { data, error } = await client.rpc("delete_banners", { p_ids: ids });
  if (error) fail("delete", error.code);
  const { removed, removed_paths: removedPaths } = deletedBannersSchema.parse(data);
  return { removed, removedPaths };
}
