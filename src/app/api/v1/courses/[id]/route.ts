import { coursePatchSchema } from "@/constants/schema-courses";
import { readIdParam, readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { COURSE_RESPONSES } from "@/messages";
import { updateCourse } from "@/modules/courses/course-editor.service";
import { notFound } from "@/modules/courses/course-rules";
import { getCourseTerms, removeCourses } from "@/modules/courses/courses.service";

type Context = { params: Promise<{ id: string }> };

/** The modes, prices and duration of a course, for the batch form. */
export const GET = withHandler(async (_request: Request, context: Context) => {
  await requireRouteAdmin();
  const terms = await getCourseTerms(await readIdParam(context));
  if (!terms) throw notFound();
  return ok(terms, COURSE_RESPONSES.loaded);
});

/** Saves one step of the wizard. */
export const PATCH = withHandler(async (request: Request, context: Context) => {
  const admin = await requireRouteAdmin();
  const id = await readIdParam(context);
  await updateCourse(id, await readJsonBody(request, coursePatchSchema), admin.id);
  return ok({ id }, COURSE_RESPONSES.saved);
});

/** Permanently deletes a course. */
export const DELETE = withHandler(async (_request: Request, context: Context) => {
  await requireRouteAdmin();
  const count = await removeCourses([await readIdParam(context)]);
  return ok(null, COURSE_RESPONSES.deleted(count));
});
