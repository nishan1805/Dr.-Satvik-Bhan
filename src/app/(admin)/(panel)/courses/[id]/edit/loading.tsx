import { Skeleton } from "@/components";

/** The wizard's shape: heading, step list and two blocks. */
export default function EditCourseLoading() {
  return (
    <main className="flex flex-col gap-4 p-4 sm:p-8">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-9 w-64" />
      <div className="flex flex-col gap-4 lg:flex-row">
        <Skeleton className="h-16 rounded-xl lg:h-72 lg:w-64 lg:shrink-0" />
        <div className="flex flex-1 flex-col gap-4">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      </div>
    </main>
  );
}
