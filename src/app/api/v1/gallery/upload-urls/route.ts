import { uploadRequestSchema } from "@/constants/schema-gallery";
import { readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { GALLERY_RESPONSES } from "@/messages";
import { createUploadTargets } from "@/modules/gallery/gallery.service";

/** Gives the browser one upload address per file. */
export const POST = withHandler(async (request: Request) => {
  await requireRouteAdmin();
  const input = await readJsonBody(request, uploadRequestSchema);
  return ok(await createUploadTargets(input), GALLERY_RESPONSES.ready);
});
