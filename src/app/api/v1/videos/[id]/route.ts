import { videoPatchSchema } from "@/constants/schema-videos";
import { readIdParam, readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { VIDEO_RESPONSES } from "@/messages";
import { removeVideo, updateVideo } from "@/modules/videos/videos.service";

type Context = { params: Promise<{ id: string }> };

/** Saves the edit popup, or just shows or hides a video. */
export const PATCH = withHandler(async (request: Request, context: Context) => {
  await requireRouteAdmin();
  const id = await readIdParam(context);
  const patch = await readJsonBody(request, videoPatchSchema);
  await updateVideo(id, patch);
  if (patch.url || patch.title !== undefined) return ok(null, VIDEO_RESPONSES.saved);
  return ok(null, patch.isVisible ? VIDEO_RESPONSES.shown : VIDEO_RESPONSES.hidden);
});

/** Permanently removes a video. */
export const DELETE = withHandler(async (_request: Request, context: Context) => {
  await requireRouteAdmin();
  await removeVideo(await readIdParam(context));
  return ok(null, VIDEO_RESPONSES.deleted);
});
