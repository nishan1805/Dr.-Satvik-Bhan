import { CardGridSkeleton, PageHeader, Skeleton } from "@/components";
import { VIDEOS_MESSAGES } from "@/messages";

/** The videos screen's own shape, shown while moving to it. */
export default function VideosLoading() {
  return (
    <main className="flex flex-col gap-5 p-4 sm:p-8">
      <PageHeader title={VIDEOS_MESSAGES.title} intro={VIDEOS_MESSAGES.intro} />
      <div className="rounded-xl border border-line-soft bg-white shadow-sm">
        <div className="flex flex-wrap justify-between gap-3 p-4 sm:p-5">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-[42px] w-full sm:w-[280px]" />
        </div>
        <CardGridSkeleton label={VIDEOS_MESSAGES.loading} />
      </div>
    </main>
  );
}
