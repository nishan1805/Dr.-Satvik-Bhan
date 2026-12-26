import { readClientIp, readJsonBody } from "@/lib/request";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { AUTH_RESPONSES } from "@/messages";
import { requestPasswordReset } from "@/modules/auth/auth.service";
import { forgotPasswordSchema } from "@/constants/schema";

/** Public: mails a reset link; answers the same for unknown addresses. */
export const POST = withHandler(async (request: Request) => {
  const { email } = await readJsonBody(request, forgotPasswordSchema);
  await requestPasswordReset(email, readClientIp(request));
  return ok(null, AUTH_RESPONSES.resetLinkSent);
});
