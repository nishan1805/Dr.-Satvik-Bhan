import { courseUploadSchema } from "@/constants/schema-courses";
import { readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { COURSE_RESPONSES } from "@/messages";
import { createUploadTarget } from "@/modules/courses/course-editor.service";

/** Gives the browser a one-time address for a thumbnail or a brochure. */
export const POST = withHandler(async (request: Request) => {
  await requireRouteAdmin();
  const upload = await readJsonBody(request, courseUploadSchema);
  return ok(await createUploadTarget(upload), COURSE_RESPONSES.added);
});
