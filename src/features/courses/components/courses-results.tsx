import { StatusTabs } from "@/components";
import { COURSE_STATUSES, COURSE_STATUS_LABELS } from "@/constants/enum";
import type { CourseListQuery } from "@/constants/schema-courses";
import { COURSES_MESSAGES as TEXT } from "@/messages";
import type { CourseCounts, CoursePage } from "@/modules/courses/courses.service";
import { coursesHref } from "../courses-url";
import { CoursesBoard } from "./courses-board";

// Server components; the ones that wait let the page show a skeleton meanwhile.

/** All and one per status. Without `counts` they show while the numbers load. */
export function CoursesTabs({ query, counts }: { query: CourseListQuery; counts?: CourseCounts }) {
  const tabs = [undefined, ...COURSE_STATUSES].map((status) => ({
    label: status ? COURSE_STATUS_LABELS[status] : TEXT.all,
    count: counts?.[status ?? "ALL"],
    href: coursesHref(query, { status }),
    isActive: query.status === status,
  }));
  return <StatusTabs label={TEXT.tabs} tabs={tabs} />;
}

export async function CountedCoursesTabs({
  query,
  data,
}: {
  query: CourseListQuery;
  data: Promise<CoursePage>;
}) {
  return <CoursesTabs query={query} counts={(await data).counts} />;
}

export async function CoursesList({
  query,
  data,
}: {
  query: CourseListQuery;
  data: Promise<CoursePage>;
}) {
  return <CoursesBoard data={await data} query={query} />;
}
