import { requireRouteAdmin } from "@/lib/require-route-admin";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { ATTENTION_MESSAGES } from "@/messages";
import { getAttention } from "@/modules/dashboard/dashboard.service";

/** What is waiting for the admin, for the bell in the top bar. */
export const GET = withHandler(async () => {
  await requireRouteAdmin();
  return ok(await getAttention(), ATTENTION_MESSAGES.loaded);
});
