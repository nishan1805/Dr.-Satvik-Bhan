import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClasses, Icon, PageHeader, TableSkeleton } from "@/components";
import { TARGET_YEARS } from "@/constants";
import { NEW_COURSE_PATH } from "@/constants/paths";
import { courseListQuerySchema } from "@/constants/schema-courses";
import {
  CountedCoursesTabs,
  CoursesList,
  CoursesTabs,
} from "@/features/courses/components/courses-results";
import { CoursesToolbar } from "@/features/courses/components/courses-toolbar";
import { coursesHref } from "@/features/courses/courses-url";
import { currentYear } from "@/lib/date";
import { yearRange } from "@/lib/utils";
import { COURSES_MESSAGES } from "@/messages";
import { listCourses } from "@/modules/courses/courses.service";

export const metadata: Metadata = { title: COURSES_MESSAGES.title };

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = courseListQuerySchema.parse(await searchParams);
  // Not awaited here: the heading and filters appear while the list is read.
  const data = listCourses(query);
  // A new filter or page shows the skeleton again and starts with nothing ticked.
  const listKey = coursesHref(query, { page: query.page });
  const thisYear = currentYear();
  const add = (
    <Link href={NEW_COURSE_PATH} className={`${buttonClasses("primary", "medium")} gap-2`}>
      <Icon name="plus" className="size-4" />
      {COURSES_MESSAGES.add}
    </Link>
  );
  return (
    <main className="flex flex-col gap-5 p-4 pb-24 sm:p-8 sm:pb-24">
      <PageHeader title={COURSES_MESSAGES.title} intro={COURSES_MESSAGES.intro} action={add} />
      <Suspense key={`tabs ${listKey}`} fallback={<CoursesTabs query={query} />}>
        <CountedCoursesTabs query={query} data={data} />
      </Suspense>
      <div className="rounded-xl border border-line-soft bg-white shadow-sm">
        <CoursesToolbar
          query={query}
          years={yearRange(thisYear, TARGET_YEARS.past, TARGET_YEARS.ahead)}
        />
        <Suspense key={listKey} fallback={<TableSkeleton label={COURSES_MESSAGES.loading} />}>
          <CoursesList query={query} data={data} />
        </Suspense>
      </div>
    </main>
  );
}
