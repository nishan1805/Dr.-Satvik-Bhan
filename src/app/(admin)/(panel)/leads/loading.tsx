import { PageHeader, Skeleton, TableSkeleton } from "@/components";
import { LEADS_MESSAGES } from "@/messages";

/** The leads screen's own shape, shown while moving to it. */
export default function LeadsLoading() {
  return (
    <main className="flex flex-col gap-5 p-4 sm:p-8">
      <PageHeader title={LEADS_MESSAGES.title} intro={LEADS_MESSAGES.intro} />
      <div className="flex flex-wrap gap-2.5">
        {["w-16", "w-20", "w-24", "w-28", "w-32"].map((width) => (
          <Skeleton key={width} className={`h-8 rounded-full ${width}`} />
        ))}
      </div>
      <div className="rounded-xl border border-line-soft bg-white shadow-sm">
        <div className="flex flex-wrap gap-2.5 p-4 sm:p-5">
          <Skeleton className="h-[42px] w-full sm:w-[280px]" />
          <Skeleton className="h-[42px] w-40" />
          <Skeleton className="h-[42px] w-40" />
        </div>
        <TableSkeleton label={LEADS_MESSAGES.loading} />
      </div>
    </main>
  );
}
