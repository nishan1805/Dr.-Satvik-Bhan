import { videoLookupSchema } from "@/constants/schema-videos";
import { readQuery } from "@/lib/request";
import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { VIDEO_RESPONSES } from "@/messages";
import { lookupVideo } from "@/modules/videos/videos.service";

/** Checks a pasted link and returns the details to preview. */
export const GET = withHandler(async (request: Request) => {
  await requireRouteAdmin();
  const { url, videoId } = readQuery(request, videoLookupSchema);
  return ok(await lookupVideo(url, videoId), VIDEO_RESPONSES.found);
});
