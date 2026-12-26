import { StatusTabs } from "@/components";
import { BANNER_PLACEMENTS } from "@/constants/enum";
import type { BannerListQuery } from "@/constants/schema-banners";
import { BANNERS_MESSAGES } from "@/messages";
import type { BannerCounts, BannerPage } from "@/modules/banners/banners.service";
import { bannersHref } from "../banners-url";
import { BannersBoard } from "./banners-board";

// Server components; the ones that wait let the page show a skeleton meanwhile.

/** All, one per placement, and Draft. Without `counts` they show while the numbers load. */
export function BannersTabs({ query, counts }: { query: BannerListQuery; counts?: BannerCounts }) {
  const isDraft = query.status === "DRAFT";
  const clear = { placement: undefined, status: undefined };
  const tabs = [
    {
      label: BANNERS_MESSAGES.all,
      count: counts?.ALL,
      href: bannersHref(query, clear),
      isActive: !query.placement && !isDraft,
    },
    ...BANNER_PLACEMENTS.map((placement) => ({
      label: BANNERS_MESSAGES.tabLabels[placement],
      count: counts?.[placement],
      href: bannersHref(query, { ...clear, placement }),
      isActive: query.placement === placement && !isDraft,
    })),
    {
      label: BANNERS_MESSAGES.draft,
      count: counts?.DRAFT,
      href: bannersHref(query, { ...clear, status: "DRAFT" }),
      isActive: isDraft && !query.placement,
    },
  ];
  return <StatusTabs label={BANNERS_MESSAGES.tabs} tabs={tabs} />;
}

export async function CountedBannersTabs({
  query,
  data,
}: {
  query: BannerListQuery;
  data: Promise<BannerPage>;
}) {
  return <BannersTabs query={query} counts={(await data).counts} />;
}

export async function BannersList({
  query,
  data,
}: {
  query: BannerListQuery;
  data: Promise<BannerPage>;
}) {
  return <BannersBoard data={await data} query={query} />;
}
