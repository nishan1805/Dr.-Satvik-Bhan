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

/** Admin sections. */
export const LEADS_PATH = "/leads";
export const COURSES_PATH = "/courses";
export const NEW_COURSE_PATH = "/courses/new";
/** A wizard step of a course; without one, its review page. */
export const editCoursePath = (id: string, step?: number) =>
  `/courses/${id}/edit${step ? `?step=${step}` : ""}`;
export const BATCHES_PATH = "/batches";
export const NEW_BATCH_PATH = "/batches/new";
export const editBatchPath = (id: string) => `/batches/${id}/edit`;
export const BANNERS_PATH = "/banners";
export const VIDEOS_PATH = "/youtube-videos";
export const GALLERY_PATH = "/gallery";

/** Lead endpoints, relative to API_V1_PATH. */
export const LEADS_API = {
  lead: (id: string) => `/leads/${id}`,
  notes: (id: string) => `/leads/${id}/notes`,
  followUp: (id: string) => `/leads/${id}/follow-up`,
  bulk: "/leads/bulk",
  export: "/leads/export",
} as const;

/** Course endpoints, relative to API_V1_PATH. `list` also serves the dropdown options. */
export const COURSES_API = {
  list: "/courses",
  course: (id: string) => `/courses/${id}`,
  status: (id: string) => `/courses/${id}/status`,
  duplicate: (id: string) => `/courses/${id}/duplicate`,
  items: (id: string, kind: string) => `/courses/${id}/${kind}`,
  item: (id: string, kind: string, itemId: string) => `/courses/${id}/${kind}/${itemId}`,
  bulk: "/courses/bulk",
  export: "/courses/export",
  uploadUrls: "/courses/upload-urls",
} as const;

/** Batch endpoints, relative to API_V1_PATH. */
export const BATCHES_API = {
  list: "/batches",
  batch: (id: string) => `/batches/${id}`,
  status: (id: string) => `/batches/${id}/status`,
  duplicate: (id: string) => `/batches/${id}/duplicate`,
} as const;

/** What needs attention, relative to API_V1_PATH. */
export const ATTENTION_API = "/attention";

/** Leads of the last 30 days with a status, the list's default period. */
export const leadsByStatusPath = (status: string) => `/leads?status=${status}`;

/** Leads with a status received up to a day; without one, whenever they came in. */
export const leadsReceivedPath = (status: string, upTo?: string) =>
  `/leads?status=${status}&range=custom${upTo ? `&to=${upTo}` : ""}`;

/** Banner endpoints, relative to API_V1_PATH. */
export const BANNERS_API = {
  list: "/banners",
  banner: (id: string) => `/banners/${id}`,
  status: (id: string) => `/banners/${id}/status`,
  duplicate: (id: string) => `/banners/${id}/duplicate`,
  bulk: "/banners/bulk",
} as const;

/** Video endpoints, relative to API_V1_PATH. */
export const VIDEOS_API = {
  list: "/videos",
  video: (id: string) => `/videos/${id}`,
  lookup: "/videos/lookup",
} as const;

/** Gallery endpoints, relative to API_V1_PATH. */
export const GALLERY_API = {
  photos: "/gallery",
  photo: (id: string) => `/gallery/${id}`,
  uploadUrls: "/gallery/upload-urls",
} as const;

/** Opens a WhatsApp chat; the number follows without "+". */
export const WHATSAPP_URL = "https://wa.me/";
