import { toLikePattern } from "@/constants/regex";
import type { CourseOption, CourseRow, OptionsQuery } from "@/constants/schema";
import * as repository from "./courses.repository";

const toOption = ({ id, name, leads }: CourseRow): CourseOption => ({
  id,
  name,
  leadCount: leads[0]?.count ?? 0,
});

/** Courses for a dropdown: one small page, filtered by what was typed. */
export async function searchCourses({ q, page, pageSize }: OptionsQuery) {
  const from = (page - 1) * pageSize;
  const range = { from, to: from + pageSize - 1 };
  const { rows, total } = await repository.findCourses(toLikePattern(q), range);
  return { items: rows.map(toOption), meta: { page, pageSize, total } };
}

/** One course as a dropdown option, or null. */
export async function findCourse(id: string): Promise<CourseOption | null> {
  const row = await repository.findCourseById(id);
  return row ? toOption(row) : null;
}
