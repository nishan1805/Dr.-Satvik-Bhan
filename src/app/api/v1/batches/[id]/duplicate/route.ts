import { readIdParam } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { BATCH_RESPONSES } from "@/messages";
import { duplicateBatch } from "@/modules/batches/batches.service";

type Context = { params: Promise<{ id: string }> };

/** Saves a hidden copy of a batch. */
export const POST = withHandler(async (_request: Request, context: Context) => {
  const admin = await requireRouteAdmin();
  await duplicateBatch(await readIdParam(context), admin.id);
  return ok(null, BATCH_RESPONSES.duplicated);
});
