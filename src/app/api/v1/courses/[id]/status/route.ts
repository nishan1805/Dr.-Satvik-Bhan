import { courseStatusSchema } from "@/constants/schema-courses";
import { readIdParam, readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { changeCourseStatus } from "@/modules/courses/courses.service";

type Context = { params: Promise<{ id: string }> };

/** Publishes, closes or hides a course, or features it on the home page. */
export const PATCH = withHandler(async (request: Request, context: Context) => {
  const admin = await requireRouteAdmin();
  const id = await readIdParam(context);
  const change = await readJsonBody(request, courseStatusSchema);
  return ok(null, await changeCourseStatus(id, change, admin.id));
});
