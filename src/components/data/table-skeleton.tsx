import { Skeleton } from "../feedback/skeleton";

/** Placeholder rows of a list with an avatar and a few columns. */
export function TableSkeleton({ label, rows = 8 }: { label: string; rows?: number }) {
  return (
    <div role="status" aria-busy="true" aria-label={label}>
      <div className="h-11 border-y border-line-soft bg-panel" />
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4 border-b border-line-soft px-4 py-4">
          <Skeleton className="size-4 shrink-0" />
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="ml-auto h-4 w-24 sm:ml-0 sm:w-36" />
          <Skeleton className="hidden h-4 w-28 md:block" />
          <Skeleton className="hidden h-4 w-24 lg:block" />
          <Skeleton className="hidden h-6 w-20 rounded-full sm:ml-auto sm:block" />
        </div>
      ))}
    </div>
  );
}
