import { galleryCreateSchema } from "@/constants/schema-gallery";
import { readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { GALLERY_RESPONSES } from "@/messages";
import { createPhotos } from "@/modules/gallery/gallery.service";

/** Saves the photos whose files were just uploaded. */
export const POST = withHandler(async (request: Request) => {
  const admin = await requireRouteAdmin();
  const count = await createPhotos(await readJsonBody(request, galleryCreateSchema), admin.id);
  return ok(null, GALLERY_RESPONSES.uploaded(count));
});
