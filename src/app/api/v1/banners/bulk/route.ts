import { bulkIdsSchema } from "@/constants/schema";
import { readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { BANNER_RESPONSES } from "@/messages";
import { removeBanners } from "@/modules/banners/banners.service";

/** Permanently deletes one or more banners. */
export const DELETE = withHandler(async (request: Request) => {
  await requireRouteAdmin();
  const { ids } = await readJsonBody(request, bulkIdsSchema);
  return ok(null, BANNER_RESPONSES.deleted(await removeBanners(ids)));
});
