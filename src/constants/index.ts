/** Roles shared by the API permission checks and the admin navigation. */
export const ROLES = {
  student: "STUDENT",
  admin: "ADMIN",
  superAdmin: "SUPER_ADMIN",
} as const;

/** Union of every role value. */
export type Role = (typeof ROLES)[keyof typeof ROLES];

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
} as const;

/** HTTP statuses used by handlers, services and the error wrapper. */
export const HTTP_STATUS = {
  ok: 200,
  badRequest: 400,
  unauthorized: 401,
  forbidden: 403,
  notFound: 404,
  internal: 500,
} as const;

/** Header that carries the shared secret on service-to-service calls. */
export const INTERNAL_SECRET_HEADER = "x-internal-secret";

/** Base path for the versioned backend, served by this same app. */
export const API_V1_PATH = "/api/v1";

/** Cookie that holds the Supabase auth session. */
export const SESSION_COOKIE_NAME = "upsc-admin-session";

/** Public sign-in route. */
export const LOGIN_PATH = "/login";

/** Landing route after sign-in. */
export const DASHBOARD_PATH = "/dashboard";

/** Status value reported by a healthy service. */
export const HEALTHY_STATUS = "ok" as const;
