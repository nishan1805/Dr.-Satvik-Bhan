import { RATE_LIMITS } from "@/constants";
import { ADMIN_ROLES, ERROR_CODES, HTTP_STATUS } from "@/constants/enum";
import { AppError } from "@/lib/errors";
import { clearRateLimit, consumeRateLimit } from "@/lib/rate-limit";
import type { SessionCookies } from "@/lib/session-cookies";
import { AUTH_MESSAGES, AUTH_RESPONSES, GENERIC_MESSAGES, VALIDATION_MESSAGES } from "@/messages";
import type {
  ChangePasswordInput,
  LoginInput,
  ResetPasswordInput,
  SessionAdmin,
} from "@/constants/schema";
import * as repository from "./auth.repository";

const rateLimitedError = () =>
  new AppError(ERROR_CODES.rateLimited, AUTH_RESPONSES.rateLimited, HTTP_STATUS.tooManyRequests);

function assertWithinLimit(key: string, rule: { limit: number; windowMs: number }): void {
  if (!consumeRateLimit(key, rule)) throw rateLimitedError();
}

/** The provider's own throttling must not read as "wrong password". */
function assertNotThrottled({ isThrottled }: repository.SignInResult): void {
  if (isThrottled) throw rateLimitedError();
}

async function setNewPassword(session: repository.AuthSession, password: string): Promise<void> {
  if ((await repository.updatePassword(session, password)) !== "weak") return;
  const message = VALIDATION_MESSAGES.passwordWeak;
  const fields = { password: message };
  throw new AppError(ERROR_CODES.validation, message, HTTP_STATUS.badRequest, fields);
}

/** The active admin behind a verified user, or null. */
async function toSessionAdmin(user: repository.AuthUser): Promise<SessionAdmin | null> {
  const profile = await repository.findAdminProfile(user.id);
  if (!profile?.is_active) return null;
  return { id: user.id, email: user.email, fullName: profile.full_name, role: profile.role };
}

/** The signed-in, active admin of these cookies, or null. Used by the proxy and pages. */
export async function findSessionAdmin(cookies: SessionCookies): Promise<SessionAdmin | null> {
  const user = await repository.findSessionUser(cookies);
  return user ? toSessionAdmin(user) : null;
}

/** The one permission check for admin route handlers and Server Actions. */
export async function requireAdmin(
  cookies: SessionCookies,
  allowedRoles: readonly SessionAdmin["role"][] = ADMIN_ROLES,
): Promise<SessionAdmin> {
  const admin = await findSessionAdmin(cookies);
  if (!admin) {
    throw new AppError(
      ERROR_CODES.unauthorized,
      GENERIC_MESSAGES.unauthorized,
      HTTP_STATUS.unauthorized,
    );
  }
  if (!allowedRoles.includes(admin.role)) {
    throw new AppError(ERROR_CODES.forbidden, GENERIC_MESSAGES.forbidden, HTTP_STATUS.forbidden);
  }
  return admin;
}

/** Signs an active admin in. Unknown, wrong and inactive accounts all answer the same. */
export async function signIn(
  cookies: SessionCookies,
  input: LoginInput,
  clientIp: string,
): Promise<SessionAdmin> {
  const limitKey = `login:${clientIp}:${input.email}`;
  assertWithinLimit(limitKey, RATE_LIMITS.login);
  const result = await repository.signInWithPassword(cookies, input.email, input.password);
  assertNotThrottled(result);
  const { user } = result;
  const admin = user ? await toSessionAdmin(user) : null;
  if (!admin) {
    if (user) await repository.signOut(cookies);
    throw new AppError(
      ERROR_CODES.invalidCredentials,
      AUTH_RESPONSES.invalidCredentials,
      HTTP_STATUS.unauthorized,
    );
  }
  clearRateLimit(limitKey);
  return admin;
}

/** Ends the current session. */
export async function logOut(cookies: SessionCookies): Promise<void> {
  await repository.signOut(cookies);
}

/** Mails a reset link. The answer never reveals whether the account exists. */
export async function requestPasswordReset(email: string, clientIp: string): Promise<void> {
  assertWithinLimit(`forgot:${clientIp}:${email}`, RATE_LIMITS.forgotPassword);
  const failure = await repository.sendResetEmail(email);
  if (failure) console.error(`Reset mail not sent: ${failure}`);
}

/** Sets a new password from a mailed token and ends every session of that account. */
export async function resetPassword(input: ResetPasswordInput, clientIp: string): Promise<void> {
  assertWithinLimit(`reset:${clientIp}`, RATE_LIMITS.resetPassword);
  const session = await repository.openRecoverySession(input.tokenHash);
  if (!session) {
    throw new AppError(ERROR_CODES.linkExpired, AUTH_MESSAGES.expiredBody, HTTP_STATUS.badRequest);
  }
  await setNewPassword(session, input.password);
  // A failed sign-out is not reported: the password is already changed.
  await repository.signOutEverywhere(session);
}

/** Changes the signed-in admin's password and ends every session, including this one. */
export async function changePassword(
  cookies: SessionCookies,
  admin: SessionAdmin,
  input: ChangePasswordInput,
): Promise<void> {
  const limitKey = `change:${admin.id}`;
  assertWithinLimit(limitKey, RATE_LIMITS.changePassword);
  const check = await repository.checkPassword(admin.email, input.currentPassword);
  assertNotThrottled(check);
  if (!check.user) {
    const message = VALIDATION_MESSAGES.wrongPassword;
    const fields = { currentPassword: message };
    throw new AppError(ERROR_CODES.wrongPassword, message, HTTP_STATUS.badRequest, fields);
  }
  const session = repository.openSession(cookies);
  await setNewPassword(session, input.password);
  const failure = await repository.signOutEverywhere(session);
  if (failure) {
    // The password is already changed, so still sign this browser out and report success.
    console.error(`Sign out after password change failed: ${failure}`);
    repository.clearSessionCookies(cookies);
  }
  clearRateLimit(limitKey);
}

/** Maps each given staff id to a name; ids that no longer exist are left out. */
export async function findAdminNames(ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const rows = await repository.findAdminNames(ids);
  return new Map(rows.map((row) => [row.id, row.full_name]));
}
