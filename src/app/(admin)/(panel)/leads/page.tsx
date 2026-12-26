import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, TableSkeleton } from "@/components";
import { CountedTabs, LeadsList, LeadsTabs } from "@/features/leads/components/leads-results";
import { LeadsToolbar } from "@/features/leads/components/leads-toolbar";
import { leadsHref } from "@/features/leads/leads-url";
import { LEADS_MESSAGES } from "@/messages";
import { findCourse } from "@/modules/courses/courses.service";
import { listLeads } from "@/modules/leads/leads.service";
import { leadListQuerySchema } from "@/constants/schema";

export const metadata: Metadata = { title: LEADS_MESSAGES.title };

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = leadListQuerySchema.parse(await searchParams);
  const now = new Date();
  // Not awaited here: the heading and filters appear while the list is read.
  const data = listLeads(query, now);
  const course = query.course ? await findCourse(query.course) : null;
  // A new filter or page shows the skeleton again and starts with nothing ticked.
  const listKey = leadsHref(query, { page: query.page });
  return (
    <main className="flex flex-col gap-5 p-4 pb-24 sm:p-8 sm:pb-24">
      <PageHeader title={LEADS_MESSAGES.title} intro={LEADS_MESSAGES.intro} />
      <Suspense key={`tabs ${listKey}`} fallback={<LeadsTabs query={query} />}>
        <CountedTabs query={query} data={data} />
      </Suspense>
      <div className="rounded-xl border border-line-soft bg-white shadow-sm">
        <LeadsToolbar query={query} course={course} />
        <Suspense key={listKey} fallback={<TableSkeleton label={LEADS_MESSAGES.loading} />}>
          <LeadsList query={query} data={data} now={now.getTime()} />
        </Suspense>
      </div>
    </main>
  );
}
