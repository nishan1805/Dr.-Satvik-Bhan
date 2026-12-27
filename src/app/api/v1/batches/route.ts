import { batchSchema } from "@/constants/schema-batches";
import { readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { BATCH_RESPONSES } from "@/messages";
import { createBatch } from "@/modules/batches/batches.service";

/** Creates a batch. */
export const POST = withHandler(async (request: Request) => {
  const admin = await requireRouteAdmin();
  await createBatch(await readJsonBody(request, batchSchema), admin.id);
  return ok(null, BATCH_RESPONSES.created);
});
