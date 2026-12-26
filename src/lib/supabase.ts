import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SESSION_COOKIE_NAME } from "@/constants";
import type { Database } from "./database.types";
import { readServerEnv } from "./env";
import type { SessionCookies } from "./session-cookies";

/** Client with the secret key (bypasses RLS). Server-only; never import from a client component. */
export function createAdminClient(): SupabaseClient<Database> {
  const env = readServerEnv();
  return createClient<Database>(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * The same client without table types, until `pnpm db:types` has run against the migrations.
 * Repositories validate every row they read instead.
 */
export function createUntypedAdminClient(): SupabaseClient {
  return createAdminClient() as unknown as SupabaseClient;
}

/** Client with the publishable key; access is governed by Row Level Security. */
export function createPublicClient(): SupabaseClient<Database> {
  const env = readServerEnv();
  return createClient<Database>(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Client acting as the signed-in admin; the session lives in httpOnly cookies. */
export function createSessionClient(cookies: SessionCookies) {
  const env = readServerEnv();
  return createServerClient<Database>(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    cookies,
    cookieOptions: {
      name: SESSION_COOKIE_NAME,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    },
  });
}
