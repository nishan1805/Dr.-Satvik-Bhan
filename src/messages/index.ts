/** Generic, user-facing copy shared by every route and module. */
export const GENERIC_MESSAGES = {
  internalError: "Something went wrong. Please try again.",
  unauthorized: "You must be signed in to do that.",
  forbidden: "You do not have access to do that.",
  notFound: "The requested resource was not found.",
  tryAgain: "Try again",
} as const;

/** Public copy used in metadata and on the home page. */
export const SITE_MESSAGES = {
  name: "UPSC Coaching Center",
  description: "Guidance, classes and resources for UPSC aspirants.",
  homeTitle: "Start your UPSC preparation",
  homeBody: "Structured learning for the civil services examination.",
} as const;

/** Copy used by the admin shell. */
export const ADMIN_MESSAGES = {
  name: "UPSC Coaching Center Admin",
  description: "Administration panel.",
  dashboardTitle: "Dashboard",
} as const;

/** Copy used on the sign-in page. */
export const LOGIN_MESSAGES = {
  title: "Sign in",
  intro: "Use your admin credentials to continue.",
} as const;

/** User-facing sentences for the health module. */
export const HEALTH_MESSAGES = {
  invalidResponse: "The health payload could not be produced.",
} as const;
