import { readIdParam, readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { LEAD_RESPONSES } from "@/messages";
import { scheduleFollowUp } from "@/modules/leads/leads.service";
import { followUpSchema } from "@/constants/schema";

type Context = { params: Promise<{ id: string }> };

/** Schedules or replaces a lead's follow-up. */
export const PUT = withHandler(async (request: Request, context: Context) => {
  const admin = await requireRouteAdmin();
  const id = await readIdParam(context);
  await scheduleFollowUp(id, await readJsonBody(request, followUpSchema), admin.id);
  return ok(null, LEAD_RESPONSES.followUpScheduled);
});
