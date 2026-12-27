import { PageHeader, Skeleton, TableSkeleton } from "@/components";
import { BATCHES_MESSAGES } from "@/messages";

/** The batches screen's own shape, shown while moving to it. */
export default function BatchesLoading() {
  return (
    <main className="flex flex-col gap-5 p-4 sm:p-8">
      <PageHeader title={BATCHES_MESSAGES.title} />
      <div className="flex flex-wrap gap-2.5">
        {["w-16", "w-20", "w-24", "w-20"].map((width, index) => (
          <Skeleton key={index} className={`h-8 rounded-full ${width}`} />
        ))}
      </div>
      <div className="rounded-xl border border-line-soft bg-white shadow-sm">
        <div className="flex flex-wrap gap-2.5 p-4 sm:p-5">
          <Skeleton className="h-[42px] w-full sm:w-[280px]" />
          <Skeleton className="h-[42px] w-36" />
          <Skeleton className="h-[42px] w-32" />
          <Skeleton className="h-[42px] w-40" />
        </div>
        <TableSkeleton label={BATCHES_MESSAGES.loading} rows={6} />
      </div>
    </main>
  );
}
