import { requireInternalAccess } from "@/lib/auth";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { HEALTH_MESSAGES } from "@/messages";
import { getHealth } from "@/modules/health/health.service";

export const dynamic = "force-dynamic";

/** Service-to-service health probe. */
export const GET = withHandler(async (request: Request) => {
  requireInternalAccess(request);
  return ok(getHealth(), HEALTH_MESSAGES.healthy);
});
