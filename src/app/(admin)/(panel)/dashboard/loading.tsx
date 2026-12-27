import { PageHeader, Skeleton } from "@/components";
import { DASHBOARD_MESSAGES } from "@/messages";

/** The dashboard's own shape, shown while moving to it. */
export default function DashboardLoading() {
  return (
    <main
      aria-busy
      aria-label={DASHBOARD_MESSAGES.loading}
      className="flex flex-col gap-4 p-4 sm:p-8"
    >
      <PageHeader title={DASHBOARD_MESSAGES.title} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((card) => (
          <Skeleton key={card} className="h-36 rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Skeleton className="h-96 rounded-xl xl:col-span-2" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </main>
  );
}
