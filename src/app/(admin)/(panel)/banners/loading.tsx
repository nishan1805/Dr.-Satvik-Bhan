import { PageHeader, Skeleton, TableSkeleton } from "@/components";
import { BANNERS_MESSAGES } from "@/messages";

/** The banners screen's own shape, shown while moving to it. */
export default function BannersLoading() {
  return (
    <main className="flex flex-col gap-5 p-4 sm:p-8">
      <PageHeader title={BANNERS_MESSAGES.title} intro={BANNERS_MESSAGES.intro} />
      <div className="flex flex-wrap gap-2.5">
        {["w-16", "w-20", "w-20", "w-20", "w-20"].map((width, index) => (
          <Skeleton key={index} className={`h-8 rounded-full ${width}`} />
        ))}
      </div>
      <div className="rounded-xl border border-line-soft bg-white shadow-sm">
        <div className="flex flex-wrap gap-2.5 p-4 sm:p-5">
          <Skeleton className="h-[42px] w-full sm:w-[280px]" />
          <Skeleton className="h-[42px] w-40" />
          <Skeleton className="h-[42px] w-36" />
        </div>
        <TableSkeleton label={BANNERS_MESSAGES.loading} rows={6} />
      </div>
    </main>
  );
}
