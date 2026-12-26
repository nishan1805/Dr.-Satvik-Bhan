import { readClientIp, readJsonBody } from "@/lib/request";
import { ok } from "@/lib/response";
import { routeCookies } from "@/lib/session-cookies";
import { withHandler } from "@/lib/with-handler";
import { AUTH_RESPONSES } from "@/messages";
import { signIn } from "@/modules/auth/auth.service";
import { loginSchema } from "@/constants/schema";

/** Public: signs an admin in and sets the session cookies. */
export const POST = withHandler(async (request: Request) => {
  const input = await readJsonBody(request, loginSchema);
  const admin = await signIn(await routeCookies(), input, readClientIp(request));
  return ok(admin, AUTH_RESPONSES.signedIn);
});
