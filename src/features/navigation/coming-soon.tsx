import { EmptyState, PageHeader } from "@/components";
import { NAV_MESSAGES } from "@/messages";

/** Page of a section that is not built yet. */
export function ComingSoon({ title }: { title: string }) {
  return (
    <main className="flex flex-col gap-5 p-4 sm:p-8">
      <PageHeader title={title} />
      <div className="rounded-xl border border-line-soft bg-white">
        <EmptyState message={NAV_MESSAGES.comingSoon} />
      </div>
    </main>
  );
}
