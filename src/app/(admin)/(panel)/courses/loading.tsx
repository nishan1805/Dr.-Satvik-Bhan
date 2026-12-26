import { PageHeader, Skeleton, TableSkeleton } from "@/components";
import { COURSES_MESSAGES } from "@/messages";

/** The courses screen's own shape, shown while moving to it. */
export default function CoursesLoading() {
  return (
    <main className="flex flex-col gap-5 p-4 sm:p-8">
      <PageHeader title={COURSES_MESSAGES.title} intro={COURSES_MESSAGES.intro} />
      <div className="flex flex-wrap gap-2.5">
        {["w-16", "w-24", "w-24", "w-20", "w-20"].map((width, index) => (
          <Skeleton key={index} className={`h-8 rounded-full ${width}`} />
        ))}
      </div>
      <div className="rounded-xl border border-line-soft bg-white shadow-sm">
        <div className="flex flex-wrap gap-2.5 p-4 sm:p-5">
          <Skeleton className="h-[42px] w-full sm:w-[280px]" />
          {["w-28", "w-28", "w-24", "w-32"].map((width, index) => (
            <Skeleton key={index} className={`h-[42px] ${width}`} />
          ))}
        </div>
        <TableSkeleton label={COURSES_MESSAGES.loading} rows={6} />
      </div>
    </main>
  );
}
