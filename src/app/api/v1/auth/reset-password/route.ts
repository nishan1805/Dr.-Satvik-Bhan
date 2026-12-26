import { readClientIp, readJsonBody } from "@/lib/request";
import { ok } from "@/lib/response";
import { withHandler } from "@/lib/with-handler";
import { AUTH_RESPONSES } from "@/messages";
import { resetPassword } from "@/modules/auth/auth.service";
import { resetPasswordSchema } from "@/constants/schema";

/** Public: sets a new password using the token from the reset mail. */
export const POST = withHandler(async (request: Request) => {
  const input = await readJsonBody(request, resetPasswordSchema);
  await resetPassword(input, readClientIp(request));
  return ok(null, AUTH_RESPONSES.passwordReset);
});
