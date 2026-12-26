import { bannerFieldsSchema } from "@/constants/schema-banners";
import { readFormBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { BANNER_RESPONSES } from "@/messages";
import { createBanner } from "@/modules/banners/banners.service";

/** Creates a banner from the add drawer (a form with two images). */
export const POST = withHandler(async (request: Request) => {
  const admin = await requireRouteAdmin();
  const { input, files } = await readFormBody(request, bannerFieldsSchema);
  await createBanner(input, files, admin.id);
  return ok(null, BANNER_RESPONSES.created);
});
