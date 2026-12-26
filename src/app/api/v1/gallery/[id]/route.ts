import { photoPatchSchema } from "@/constants/schema-gallery";
import { readIdParam, readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { GALLERY_RESPONSES } from "@/messages";
import { removePhoto, updatePhoto } from "@/modules/gallery/gallery.service";

type Context = { params: Promise<{ id: string }> };

/** Saves the edit popup, or just shows or hides a photo. */
export const PATCH = withHandler(async (request: Request, context: Context) => {
  await requireRouteAdmin();
  const id = await readIdParam(context);
  const patch = await readJsonBody(request, photoPatchSchema);
  await updatePhoto(id, patch);
  if (patch.title !== undefined) return ok(null, GALLERY_RESPONSES.saved);
  return ok(null, patch.isVisible ? GALLERY_RESPONSES.shown : GALLERY_RESPONSES.hidden);
});

/** Permanently removes a photo and its file. */
export const DELETE = withHandler(async (_request: Request, context: Context) => {
  await requireRouteAdmin();
  await removePhoto(await readIdParam(context));
  return ok(null, GALLERY_RESPONSES.deleted);
});
