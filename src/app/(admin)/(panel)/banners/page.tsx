import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, TableSkeleton } from "@/components";
import { bannerListQuerySchema } from "@/constants/schema-banners";
import { bannersHref } from "@/features/banners/banners-url";
import { AddBannerButton } from "@/features/banners/components/banner-drawer";
import {
  BannersList,
  BannersTabs,
  CountedBannersTabs,
} from "@/features/banners/components/banners-results";
import { BannersToolbar } from "@/features/banners/components/banners-toolbar";
import { BANNERS_MESSAGES } from "@/messages";
import { listBanners } from "@/modules/banners/banners.service";

export const metadata: Metadata = { title: BANNERS_MESSAGES.title };

export default async function BannersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = bannerListQuerySchema.parse(await searchParams);
  // Not awaited here: the heading and filters appear while the list is read.
  const data = listBanners(query);
  // A new filter or page shows the skeleton again and starts with nothing ticked.
  const listKey = bannersHref(query, { page: query.page });
  return (
    <main className="flex flex-col gap-5 p-4 pb-24 sm:p-8 sm:pb-24">
      <PageHeader
        title={BANNERS_MESSAGES.title}
        intro={BANNERS_MESSAGES.intro}
        action={<AddBannerButton />}
      />
      <Suspense key={`tabs ${listKey}`} fallback={<BannersTabs query={query} />}>
        <CountedBannersTabs query={query} data={data} />
      </Suspense>
      <div className="rounded-xl border border-line-soft bg-white shadow-sm">
        <BannersToolbar query={query} />
        <Suspense key={listKey} fallback={<TableSkeleton label={BANNERS_MESSAGES.loading} />}>
          <BannersList query={query} data={data} />
        </Suspense>
      </div>
    </main>
  );
}
