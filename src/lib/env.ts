import { z } from "zod";

type EnvSource = Record<string, string | undefined>;

const serverEnvSchema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  SUPABASE_SECRET_KEY: z.string().min(1),
  API_INTERNAL_SECRET: z.string().min(1),
  // Without it videos still work, but their length and channel are not shown.
  YOUTUBE_API_KEY: z.string().optional(),
});

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
});

/** Validated server-only configuration. Never call this from a client component. */
export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Validated browser-safe configuration. */
export type PublicEnv = z.infer<typeof publicEnvSchema>;

/** Reads and validates server variables once at startup. */
export function readServerEnv(source: EnvSource = process.env): ServerEnv {
  return serverEnvSchema.parse(source);
}

/** Reads and validates the NEXT_PUBLIC_ variables used by the browser. */
export function readPublicEnv(source: EnvSource = process.env): PublicEnv {
  return publicEnvSchema.parse(source);
}
