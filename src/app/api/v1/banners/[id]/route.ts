import { bannerFieldsSchema } from "@/constants/schema-banners";
import { readFormBody, readIdParam } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { BANNER_RESPONSES } from "@/messages";
import { updateBanner } from "@/modules/banners/banners.service";

type Context = { params: Promise<{ id: string }> };

/** Saves the edit drawer. */
export const PATCH = withHandler(async (request: Request, context: Context) => {
  const admin = await requireRouteAdmin();
  const id = await readIdParam(context);
  const { input, files } = await readFormBody(request, bannerFieldsSchema);
  await updateBanner(id, input, files, admin.id);
  return ok(null, BANNER_RESPONSES.saved);
});
