import { readIdParam } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { COURSE_RESPONSES } from "@/messages";
import { duplicateCourse } from "@/modules/courses/courses.service";

type Context = { params: Promise<{ id: string }> };

/** Copies a course as a draft. */
export const POST = withHandler(async (_request: Request, context: Context) => {
  const admin = await requireRouteAdmin();
  await duplicateCourse(await readIdParam(context), admin.id);
  return ok(null, COURSE_RESPONSES.duplicated);
});
