import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { readServerEnv } from "./env";

/** Client with the service role key. Server-only; never import from a client component. */
export function createAdminClient(): SupabaseClient<Database> {
  const env = readServerEnv();
  return createClient<Database>(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Client with the anon key; access is governed by Row Level Security. */
export function createPublicClient(): SupabaseClient<Database> {
  const env = readServerEnv();
  return createClient<Database>(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
