import { courseIdsSchema } from "@/constants/schema-courses";
import { readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { COURSE_RESPONSES } from "@/messages";
import { removeCourses } from "@/modules/courses/courses.service";

/** Permanently deletes one or more courses. */
export const DELETE = withHandler(async (request: Request) => {
  await requireRouteAdmin();
  const { ids } = await readJsonBody(request, courseIdsSchema);
  return ok(null, COURSE_RESPONSES.deleted(await removeCourses(ids)));
});
