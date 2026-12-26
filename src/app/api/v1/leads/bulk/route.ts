import { LEAD_STATUS_LABELS } from "@/constants/enum";
import { readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { LEAD_RESPONSES } from "@/messages";
import { removeLeads, setLeadsStatus } from "@/modules/leads/leads.service";
import { bulkIdsSchema, bulkStatusSchema } from "@/constants/schema";

/** Changes the status of one or more leads. */
export const PATCH = withHandler(async (request: Request) => {
  const admin = await requireRouteAdmin();
  const { ids, status } = await readJsonBody(request, bulkStatusSchema);
  const changed = await setLeadsStatus(ids, status, admin.id);
  return ok(null, LEAD_RESPONSES.statusChanged(changed, LEAD_STATUS_LABELS[status]));
});

/** Permanently deletes one or more leads. */
export const DELETE = withHandler(async (request: Request) => {
  await requireRouteAdmin();
  const { ids } = await readJsonBody(request, bulkIdsSchema);
  return ok(null, LEAD_RESPONSES.deleted(await removeLeads(ids)));
});
