import { batchSchema } from "@/constants/schema-batches";
import { readIdParam, readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { BATCH_RESPONSES } from "@/messages";
import { removeBatch, updateBatch } from "@/modules/batches/batches.service";

type Context = { params: Promise<{ id: string }> };

/** Saves the edit form of a batch. */
export const PATCH = withHandler(async (request: Request, context: Context) => {
  const admin = await requireRouteAdmin();
  const id = await readIdParam(context);
  await updateBatch(id, await readJsonBody(request, batchSchema), admin.id);
  return ok(null, BATCH_RESPONSES.updated);
});

/** Permanently deletes a batch. */
export const DELETE = withHandler(async (_request: Request, context: Context) => {
  await requireRouteAdmin();
  await removeBatch(await readIdParam(context));
  return ok(null, BATCH_RESPONSES.deleted);
});
