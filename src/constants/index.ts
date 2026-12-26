/** First page number in every list endpoint. */
export const FIRST_PAGE_NUMBER = 1;

/** Smallest page size a client may request. */
export const MIN_PAGE_SIZE = 1;

/** Page size used when a client does not request one. */
export const DEFAULT_PAGE_SIZE = 20;

/** Largest page size a client may request. */
export const MAX_PAGE_SIZE = 100;

/** Header that carries the shared secret on service-to-service calls. */
export const INTERNAL_SECRET_HEADER = "x-internal-secret";

/** Cookie that holds the Supabase auth session (chunked as name.0, name.1 …). */
export const SESSION_COOKIE_NAME = "upsc-admin-session";

/** Login page query parameter that explains why the visitor was sent there. */
export const SESSION_EXPIRED_REASON = "expired";

/** Password length limits; the upper one is the bcrypt limit. */
export const PASSWORD_LENGTH = { min: 8, max: 72 } as const;

const MINUTE_MS = 60_000;

/** Attempts allowed per time window for the sensitive auth endpoints. */
export const RATE_LIMITS = {
  login: { limit: 5, windowMs: 15 * MINUTE_MS },
  forgotPassword: { limit: 3, windowMs: 15 * MINUTE_MS },
  resetPassword: { limit: 5, windowMs: 15 * MINUTE_MS },
  changePassword: { limit: 5, windowMs: 15 * MINUTE_MS },
} as const;

/** Status value reported by a healthy service. */
export const HEALTHY_STATUS = "ok" as const;
