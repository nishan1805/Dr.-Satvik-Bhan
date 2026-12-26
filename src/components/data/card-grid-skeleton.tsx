import { Skeleton } from "../feedback/skeleton";

/** Placeholder for a grid of picture cards. */
export function CardGridSkeleton({ label, cards = 8 }: { label: string; cards?: number }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4 border-t border-line-soft p-4 sm:p-5"
    >
      {Array.from({ length: cards }, (_, index) => (
        <div key={index} className="overflow-hidden rounded-xl border border-line-soft">
          <Skeleton className="aspect-video w-full !rounded-none" />
          <div className="flex flex-col gap-2 p-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-9 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
