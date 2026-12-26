// Fixed sets of values. `as const` objects, not TS enums: Node scripts import this file directly.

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
