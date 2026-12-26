import { readJsonBody } from "@/lib/request";
import { ok } from "@/lib/response";
import { routeCookies } from "@/lib/session-cookies";
import { withHandler } from "@/lib/with-handler";
import { AUTH_RESPONSES } from "@/messages";
import { changePassword, requireAdmin } from "@/modules/auth/auth.service";
import { changePasswordSchema } from "@/constants/schema";

/** Changes the signed-in admin's password. */
export const POST = withHandler(async (request: Request) => {
  const cookies = await routeCookies();
  const admin = await requireAdmin(cookies);
  const input = await readJsonBody(request, changePasswordSchema);
  await changePassword(cookies, admin, input);
  return ok(null, AUTH_RESPONSES.passwordChanged);
});
