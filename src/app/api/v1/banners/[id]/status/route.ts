import { bannerStatusSchema } from "@/constants/schema-banners";
import { readIdParam, readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { BANNER_RESPONSES } from "@/messages";
import { setBannerActive } from "@/modules/banners/banners.service";

type Context = { params: Promise<{ id: string }> };

/** Turns a banner on or pauses it. */
export const PATCH = withHandler(async (request: Request, context: Context) => {
  const admin = await requireRouteAdmin();
  const id = await readIdParam(context);
  const change = await readJsonBody(request, bannerStatusSchema);
  await setBannerActive(id, change, admin.id);
  return ok(null, change.isActive ? BANNER_RESPONSES.turnedOn : BANNER_RESPONSES.paused);
});
