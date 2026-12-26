import {
  isAuthRetryableFetchError,
  type AuthError,
  type SupabaseClient,
} from "@supabase/supabase-js";
import { SESSION_COOKIE_NAME } from "@/constants";
import { HTTP_STATUS } from "@/constants/enum";
import { adminProfileRowSchema, type AdminProfileRow } from "@/constants/schema";
import type { SessionCookies } from "@/lib/session-cookies";
import { createPublicClient, createUntypedAdminClient, createSessionClient } from "@/lib/supabase";

/** Identity returned by Supabase Auth. */
export type AuthUser = { id: string; email: string };

/** `user` is null when the credentials are refused or the provider is throttling. */
export type SignInResult = { user: AuthUser | null; isThrottled: boolean };

/** An authenticated connection to the auth provider; services only pass it back in here. */
export type AuthSession = Pick<SupabaseClient, "auth">;

/** "unchanged" means the account already has that password. */
export type PasswordUpdate = "updated" | "unchanged" | "weak";

type MaybeUser = { id: string; email?: string } | null;

const toAuthUser = (user: MaybeUser): AuthUser | null =>
  user ? { id: user.id, email: user.email ?? "" } : null;

/** Throws on outages, so they are not mistaken for bad credentials or a dead link. */
function assertProviderHealthy(error: AuthError | null): void {
  if (!error) return;
  if (isAuthRetryableFetchError(error) || (error.status ?? 0) >= HTTP_STATUS.internal) throw error;
}

function toSignInResult(user: MaybeUser, error: AuthError | null): SignInResult {
  assertProviderHealthy(error);
  return { user: toAuthUser(user), isThrottled: error?.status === HTTP_STATUS.tooManyRequests };
}

/** Signs in and writes the session cookies. */
export async function signInWithPassword(
  cookies: SessionCookies,
  email: string,
  password: string,
): Promise<SignInResult> {
  const client = createSessionClient(cookies);
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  return toSignInResult(data.user, error);
}

/** Checks a password without touching the caller's cookies. */
export async function checkPassword(email: string, password: string): Promise<SignInResult> {
  const client = createPublicClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  const result = toSignInResult(data.user, error);
  if (data.session) await client.auth.signOut({ scope: "local" });
  return result;
}

/** The user of the current session, verified with the auth server. */
export async function findSessionUser(cookies: SessionCookies): Promise<AuthUser | null> {
  const { data, error } = await createSessionClient(cookies).auth.getUser();
  assertProviderHealthy(error);
  return toAuthUser(data.user);
}

/** The admin profile of a user, or null when they are not staff. */
export async function findAdminProfile(userId: string): Promise<AdminProfileRow | null> {
  const { data, error } = await createUntypedAdminClient()
    .from("admin_profiles")
    .select("full_name, role, is_active")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(`admin_profiles read failed: ${error.code}`);
  return data ? adminProfileRowSchema.parse(data) : null;
}

/** Ends this session and clears its cookies. */
export async function signOut(cookies: SessionCookies): Promise<void> {
  const { error } = await createSessionClient(cookies).auth.signOut({ scope: "local" });
  assertProviderHealthy(error);
}

/** Asks Supabase to mail a reset link. Returns the provider's error code, if any. */
export async function sendResetEmail(email: string): Promise<string | null> {
  const { error } = await createPublicClient().auth.resetPasswordForEmail(email);
  assertProviderHealthy(error);
  return error ? (error.code ?? error.name) : null;
}

/** The session of the signed-in admin. */
export function openSession(cookies: SessionCookies): AuthSession {
  return createSessionClient(cookies);
}

/** A session for a mailed reset token; null when it was already used or has expired. */
export async function openRecoverySession(tokenHash: string): Promise<AuthSession | null> {
  const client = createPublicClient();
  const { data, error } = await client.auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
  assertProviderHealthy(error);
  return data.session ? client : null;
}

/** Sets the password of the session's user. */
export async function updatePassword(
  session: AuthSession,
  password: string,
): Promise<PasswordUpdate> {
  const { error } = await session.auth.updateUser({ password });
  if (!error) return "updated";
  if (error.code === "same_password") return "unchanged";
  if (error.code === "weak_password") return "weak";
  throw new Error(`password update failed: ${error.code ?? error.name}`);
}

/** Ends every session of the user. Returns the name of the failure, if any. */
export async function signOutEverywhere(session: AuthSession): Promise<string | null> {
  const { error } = await session.auth.signOut({ scope: "global" });
  return error?.name ?? null;
}

/** Removes the session cookies from this browser without calling the provider. */
export function clearSessionCookies(cookies: SessionCookies): void {
  const stale = cookies.getAll().filter(({ name }) => name.startsWith(SESSION_COOKIE_NAME));
  cookies.setAll(stale.map(({ name }) => ({ name, value: "", options: { maxAge: 0, path: "/" } })));
}

/** Names of staff members, for showing who wrote something. */
export async function findAdminNames(ids: string[]): Promise<{ id: string; full_name: string }[]> {
  const { data, error } = await createUntypedAdminClient()
    .from("admin_profiles")
    .select("id, full_name")
    .in("id", ids);
  if (error) throw new Error(`admin_profiles read failed: ${error.code}`);
  return data;
}
