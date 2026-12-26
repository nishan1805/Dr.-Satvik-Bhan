import { ok } from "@/lib/response";
import { routeCookies } from "@/lib/session-cookies";
import { withHandler } from "@/lib/with-handler";
import { AUTH_RESPONSES } from "@/messages";
import { logOut, requireAdmin } from "@/modules/auth/auth.service";

/** Ends the signed-in admin's session. */
export const POST = withHandler(async () => {
  const cookies = await routeCookies();
  await requireAdmin(cookies);
  await logOut(cookies);
  return ok(null, AUTH_RESPONSES.loggedOut);
});
