import { videoFieldsSchema } from "@/constants/schema-videos";
import { readJsonBody } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { VIDEO_RESPONSES } from "@/messages";
import { createVideo } from "@/modules/videos/videos.service";

/** Adds a video. */
export const POST = withHandler(async (request: Request) => {
  const admin = await requireRouteAdmin();
  await createVideo(await readJsonBody(request, videoFieldsSchema), admin.id);
  return ok(null, VIDEO_RESPONSES.created);
});
