import { batchStatusSchema } from "@/constants/schema-batches";
import { readIdParam, readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { changeBatchStatus } from "@/modules/batches/batches.service";

type Context = { params: Promise<{ id: string }> };

/** Opens, closes or marks a batch as upcoming. */
export const PATCH = withHandler(async (request: Request, context: Context) => {
  const admin = await requireRouteAdmin();
  const id = await readIdParam(context);
  const { status } = await readJsonBody(request, batchStatusSchema);
  return ok(null, await changeBatchStatus(id, status, admin.id));
});
