import { Skeleton } from "@/components";
import { BATCH_FORM_MESSAGES } from "@/messages";

/** The batch form's own shape, shown while it is read. */
export default function EditBatchLoading() {
  return (
    <main
      aria-busy
      aria-label={BATCH_FORM_MESSAGES.loadingBatch}
      className="flex flex-col gap-4 p-4 sm:p-8"
    >
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-8 w-56" />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <div className="flex flex-1 flex-col gap-4">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-52 w-full rounded-xl" />
        </div>
        <Skeleton className="h-52 w-full rounded-xl lg:w-80" />
      </div>
    </main>
  );
}
