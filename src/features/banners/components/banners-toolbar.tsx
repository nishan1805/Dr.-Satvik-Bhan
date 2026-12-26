"use client";

import { SearchInput, Select } from "@/components";
import {
  BANNER_PLACEMENTS,
  BANNER_PLACEMENT_LABELS,
  BANNER_STATUSES,
  BANNER_STATUS_LABELS,
  type BannerPlacement,
  type BannerStatus,
} from "@/constants/enum";
import type { BannerListQuery } from "@/constants/schema-banners";
import { BANNERS_MESSAGES } from "@/messages";
import { useBannersFilters } from "../hooks/use-banners";

const DOTS: Record<BannerStatus, string> = {
  ACTIVE: "bg-success",
  SCHEDULED: "bg-info",
  INACTIVE: "bg-subtle",
  DRAFT: "bg-warning-strong",
};

const PLACEMENTS = [
  { value: "", label: BANNERS_MESSAGES.allPlacements },
  ...BANNER_PLACEMENTS.map((value) => ({ value, label: BANNER_PLACEMENT_LABELS[value] })),
];
const STATUSES = [
  { value: "", label: BANNERS_MESSAGES.allStatuses },
  ...BANNER_STATUSES.map((value) => ({
    value,
    label: BANNER_STATUS_LABELS[value],
    dot: DOTS[value],
  })),
];

/** Search, placement and status filters above the table. */
export function BannersToolbar({ query }: { query: BannerListQuery }) {
  const { setFilters, isPending } = useBannersFilters(query);
  return (
    <div aria-busy={isPending} className="flex flex-wrap items-center gap-2.5 p-4 sm:p-5">
      <SearchInput
        value={query.q}
        placeholder={BANNERS_MESSAGES.searchPlaceholder}
        onSearch={(q) => setFilters({ q })}
      />
      <Select
        variant="filter"
        label={BANNERS_MESSAGES.placement}
        value={query.placement ?? ""}
        options={PLACEMENTS}
        onChange={(value) => setFilters({ placement: (value || undefined) as BannerPlacement })}
      />
      <Select
        variant="filter"
        label={BANNERS_MESSAGES.status}
        value={query.status ?? ""}
        options={STATUSES}
        onChange={(value) => setFilters({ status: (value || undefined) as BannerStatus })}
      />
    </div>
  );
}
