import { readQuery } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { okList } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { LEAD_RESPONSES } from "@/messages";
import { searchCourses } from "@/modules/courses/courses.service";
import { optionsQuerySchema } from "@/constants/schema";

/** Course options for dropdowns, a few at a time. */
export const GET = withHandler(async (request: Request) => {
  await requireRouteAdmin();
  const { items, meta } = await searchCourses(readQuery(request, optionsQuerySchema));
  return okList(items, meta, LEAD_RESPONSES.coursesLoaded);
});
