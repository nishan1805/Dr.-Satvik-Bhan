import { readIdParam } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { BANNER_RESPONSES } from "@/messages";
import { duplicateBanner } from "@/modules/banners/banners.service";

type Context = { params: Promise<{ id: string }> };

/** Copies a banner as a draft. */
export const POST = withHandler(async (_request: Request, context: Context) => {
  const admin = await requireRouteAdmin();
  await duplicateBanner(await readIdParam(context), admin.id);
  return ok(null, BANNER_RESPONSES.duplicated);
});
