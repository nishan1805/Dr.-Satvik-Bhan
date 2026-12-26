// Every URL path in the app: backend endpoints and page routes.

/** Start of every backend URL, used to tell API requests from page requests. */
export const API_PREFIX = "/api/";

/** Base path for the versioned backend, served by this same app. */
export const API_V1_PATH = `${API_PREFIX}v1`;

/** Auth endpoints, relative to API_V1_PATH. */
export const AUTH_API = {
  login: "/auth/login",
  logout: "/auth/logout",
  forgotPassword: "/auth/forgot-password",
  resetPassword: "/auth/reset-password",
  changePassword: "/auth/change-password",
} as const;

/** Health probe, relative to API_V1_PATH. */
export const HEALTH_API = "/health";

/** Public sign-in route. */
export const LOGIN_PATH = "/login";

/** Public route that asks for a password reset mail. */
export const FORGOT_PASSWORD_PATH = "/forgot-password";

/** Public route opened from the password reset mail. */
export const RESET_PASSWORD_PATH = "/reset-password";

/** Landing route after sign-in. */
export const DASHBOARD_PATH = "/dashboard";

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
  `${API_V1_PATH}${HEALTH_API}`,
]);
