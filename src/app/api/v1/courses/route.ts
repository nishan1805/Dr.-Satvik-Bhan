import { readJsonBody, readQuery } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok, okList } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { COURSE_RESPONSES, LEAD_RESPONSES } from "@/messages";
import { createCourse } from "@/modules/courses/course-editor.service";
import { searchCourses } from "@/modules/courses/courses.service";
import { optionsQuerySchema } from "@/constants/schema";
import { courseCreateSchema } from "@/constants/schema-courses";

/** Course options for dropdowns, a few at a time. */
export const GET = withHandler(async (request: Request) => {
  await requireRouteAdmin();
  const { items, meta } = await searchCourses(readQuery(request, optionsQuerySchema));
  return okList(items, meta, LEAD_RESPONSES.coursesLoaded);
});

/** Saves step 1 of a new course as a draft. */
export const POST = withHandler(async (request: Request) => {
  const admin = await requireRouteAdmin();
  const input = await readJsonBody(request, courseCreateSchema);
  return ok({ id: await createCourse(input, admin.id) }, COURSE_RESPONSES.created);
});
