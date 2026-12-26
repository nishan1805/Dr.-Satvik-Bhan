/** Roles shared by the API permission checks and the admin navigation. */
export const ROLES = {
  student: "STUDENT",
  admin: "ADMIN",
  superAdmin: "SUPER_ADMIN",
} as const;

/** Union of every role value. */
export type Role = (typeof ROLES)[keyof typeof ROLES];

/** Roles that may use the admin panel. */
export const ADMIN_ROLES = [ROLES.admin, ROLES.superAdmin] as const;

/** Label shown for each admin role. */
export const ADMIN_ROLE_LABELS = {
  [ROLES.admin]: "Admin",
  [ROLES.superAdmin]: "Super Admin",
} as const;

/** First page number in every list endpoint. */
export const FIRST_PAGE_NUMBER = 1;

/** Smallest page size a client may request. */
export const MIN_PAGE_SIZE = 1;

/** Page size used when a client does not request one. */
export const DEFAULT_PAGE_SIZE = 20;

/** Largest page size a client may request. */
export const MAX_PAGE_SIZE = 100;

/** Stable codes used in every error envelope. */
export const ERROR_CODES = {
  internal: "INTERNAL_ERROR",
  unauthorized: "UNAUTHORIZED",
  forbidden: "FORBIDDEN",
  notFound: "NOT_FOUND",
  validation: "VALIDATION_ERROR",
  invalidCredentials: "INVALID_CREDENTIALS",
  wrongPassword: "WRONG_PASSWORD",
  linkExpired: "LINK_EXPIRED",
  rateLimited: "RATE_LIMITED",
  network: "NETWORK_ERROR",
  unavailable: "SERVICE_UNAVAILABLE",
} as const;

/** HTTP statuses used by handlers, services and the error wrapper. */
export const HTTP_STATUS = {
  ok: 200,
  badRequest: 400,
  unauthorized: 401,
  forbidden: 403,
  notFound: 404,
  tooManyRequests: 429,
  internal: 500,
  unavailable: 503,
} as const;

/** Header that carries the shared secret on service-to-service calls. */
export const INTERNAL_SECRET_HEADER = "x-internal-secret";

/** Base path for the versioned backend, served by this same app. */
export const API_V1_PATH = "/api/v1";

/** Cookie that holds the Supabase auth session (chunked as name.0, name.1 …). */
export const SESSION_COOKIE_NAME = "upsc-admin-session";

/** Public sign-in route. */
export const LOGIN_PATH = "/login";

/** Public route that asks for a password reset mail. */
export const FORGOT_PASSWORD_PATH = "/forgot-password";

/** Public route opened from the password reset mail. */
export const RESET_PASSWORD_PATH = "/reset-password";

/** Landing route after sign-in. */
export const DASHBOARD_PATH = "/dashboard";

/** Auth endpoints, relative to API_V1_PATH. */
export const AUTH_API = {
  login: "/auth/login",
  logout: "/auth/logout",
  forgotPassword: "/auth/forgot-password",
  resetPassword: "/auth/reset-password",
  changePassword: "/auth/change-password",
} as const;

/** Routes reachable signed out. Everything else is protected (code-rules 9.4). */
export const PUBLIC_ROUTES: ReadonlySet<string> = new Set([
  "/",
  "/robots.txt",
  "/sitemap.xml",
  LOGIN_PATH,
  FORGOT_PASSWORD_PATH,
  RESET_PASSWORD_PATH,
  `${API_V1_PATH}${AUTH_API.login}`,
  `${API_V1_PATH}${AUTH_API.forgotPassword}`,
  `${API_V1_PATH}${AUTH_API.resetPassword}`,
  // Guarded by its own shared secret, not by an admin session.
  `${API_V1_PATH}/health`,
]);

/** Login page query parameter that explains why the visitor was sent there. */
export const SESSION_EXPIRED_REASON = "expired";

/** Password length limits; the upper one is the bcrypt limit. */
export const PASSWORD_LENGTH = { min: 8, max: 72 } as const;

/**
 * Characters a new password must contain. Matches Supabase's
 * "lower_upper_letters_digits_symbols" requirement, so both accept the same passwords.
 */
export const PASSWORD_RULES = {
  lowercase: /[a-z]/,
  uppercase: /[A-Z]/,
  digit: /[0-9]/,
  special: /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/,
} as const;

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
