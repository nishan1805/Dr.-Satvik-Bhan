import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClasses, Icon, PageHeader, TableSkeleton } from "@/components";
import { NEW_BATCH_PATH } from "@/constants/paths";
import { batchListQuerySchema } from "@/constants/schema-batches";
import { batchesHref } from "@/features/batches/batches-url";
import {
  BatchesList,
  BatchesTabs,
  CountedBatchesTabs,
} from "@/features/batches/components/batches-results";
import { BatchesToolbar } from "@/features/batches/components/batches-toolbar";
import { BATCHES_MESSAGES } from "@/messages";
import { listBatches } from "@/modules/batches/batches.service";
import { findCourse } from "@/modules/courses/courses.service";

export const metadata: Metadata = { title: BATCHES_MESSAGES.title };

const addButton = (
  <Link href={NEW_BATCH_PATH} className={buttonClasses("primary", "medium")}>
    <Icon name="plus" />
    {BATCHES_MESSAGES.add}
  </Link>
);

export default async function BatchesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = batchListQuerySchema.parse(await searchParams);
  // Not awaited here: the heading and filters appear while the list is read.
  const data = listBatches(query);
  const course = query.courseId ? await findCourse(query.courseId) : null;
  // A new filter or page shows the skeleton again.
  const listKey = batchesHref(query, { page: query.page });
  return (
    <main className="flex flex-col gap-5 p-4 pb-24 sm:p-8 sm:pb-24">
      <PageHeader title={BATCHES_MESSAGES.title} action={addButton} />
      <Suspense key={`tabs ${listKey}`} fallback={<BatchesTabs query={query} />}>
        <CountedBatchesTabs query={query} data={data} />
      </Suspense>
      <div className="rounded-xl border border-line-soft bg-white shadow-sm">
        <BatchesToolbar query={query} course={course && { id: course.id, name: course.name }} />
        <Suspense key={listKey} fallback={<TableSkeleton label={BATCHES_MESSAGES.loading} />}>
          <BatchesList query={query} data={data} />
        </Suspense>
      </div>
    </main>
  );
}
