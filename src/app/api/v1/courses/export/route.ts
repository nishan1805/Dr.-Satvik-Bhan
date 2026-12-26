import { courseExportSchema } from "@/constants/schema-courses";
import { toLocalDate } from "@/lib/date";
import { readQuery } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { csvFile } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { exportCourses } from "@/modules/courses/courses.service";

/** Downloads the chosen courses as CSV. Errors still use the standard envelope. */
export const GET = withHandler(async (request: Request) => {
  await requireRouteAdmin();
  const { ids } = readQuery(request, courseExportSchema);
  const fileName = `courses-${toLocalDate(new Date())}.csv`;
  return csvFile(fileName, await exportCourses(ids));
});
