import { readIdParam, readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { LEAD_RESPONSES } from "@/messages";
import { getLead, updateLeadDetails } from "@/modules/leads/leads.service";
import { leadDetailsSchema } from "@/constants/schema";

type Context = { params: Promise<{ id: string }> };

/** One lead with its notes. */
export const GET = withHandler(async (_request: Request, context: Context) => {
  await requireRouteAdmin();
  return ok(await getLead(await readIdParam(context)), LEAD_RESPONSES.loaded);
});

/** Changes a lead's basic details. */
export const PATCH = withHandler(async (request: Request, context: Context) => {
  const admin = await requireRouteAdmin();
  const id = await readIdParam(context);
  await updateLeadDetails(id, await readJsonBody(request, leadDetailsSchema), admin.id);
  return ok(null, LEAD_RESPONSES.updated);
});
