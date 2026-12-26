import { CardGridSkeleton, PageHeader, Skeleton } from "@/components";
import { GALLERY_MESSAGES } from "@/messages";

/** The gallery screen's own shape, shown while moving to it. */
export default function GalleryLoading() {
  return (
    <main className="flex flex-col gap-5 p-4 sm:p-8">
      <PageHeader title={GALLERY_MESSAGES.title} intro={GALLERY_MESSAGES.intro} />
      <div className="rounded-xl border border-line-soft bg-white shadow-sm">
        <div className="p-4 sm:p-5">
          <Skeleton className="h-[42px] w-full sm:w-[280px]" />
        </div>
        <CardGridSkeleton label={GALLERY_MESSAGES.loading} />
      </div>
    </main>
  );
}
