import { toLocalDate } from "@/lib/date";
import { readQuery } from "@/lib/request";
import { csvFile } from "@/lib/response";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { withHandler } from "@/lib/with-handler";
import { exportLeads } from "@/modules/leads/leads.service";
import { exportQuerySchema } from "@/constants/schema";

/** Downloads the chosen leads as CSV. Errors still use the standard envelope. */
export const GET = withHandler(async (request: Request) => {
  await requireRouteAdmin();
  const { ids } = readQuery(request, exportQuerySchema);
  const fileName = `leads-${toLocalDate(new Date())}.csv`;
  return csvFile(fileName, await exportLeads(ids));
});
