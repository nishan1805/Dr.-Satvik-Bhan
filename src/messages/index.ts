/** Generic, user-facing copy shared by every route and module. */
export const GENERIC_MESSAGES = {
  internalError: "Something went wrong. Please try again.",
  unauthorized: "You must be signed in to do that.",
  forbidden: "You do not have access to do that.",
  notFound: "The requested resource was not found.",
  tryAgain: "Try again",
  networkError: "Check your connection and try again.",
  unavailable: "The service is temporarily unavailable. Please try again shortly.",
} as const;

/** Public copy used in metadata and on the home page. */
export const SITE_MESSAGES = {
  loading: "Loading…",
  name: "UPSC Coaching Center",
  description: "Guidance, classes and resources for UPSC aspirants.",
  homeTitle: "Start your UPSC preparation",
  homeBody: "Structured learning for the civil services examination.",
} as const;

/** Institute brand shown in the admin panel. */
export const BRAND_MESSAGES = {
  name: "Dr. Satvik Bhan",
  tagline: "UPSC Civil Services Classes",
} as const;

/** Copy used by the admin shell. */
export const ADMIN_MESSAGES = {
  name: "Dr. Satvik Bhan Admin",
  description: "Administration panel.",
} as const;

/** User-facing sentences for the health module. */
export const HEALTH_MESSAGES = {
  healthy: "Service is healthy.",
  invalidResponse: "The health payload could not be produced.",
} as const;

/** Generic labels used by shared components. */
export const UI_MESSAGES = {
  showPassword: "Show password",
  hidePassword: "Hide password",
  close: "Close",
  showEntries: "Show entries",
  showing: (from: number, to: number, total: number, noun: string) =>
    `Showing ${from}–${to} of ${total} ${noun}`,
  previousPage: "Previous page",
  nextPage: "Next page",
  noMatches: "No matches.",
  noOptions: "Nothing added yet.",
  searching: "Searching…",
  errorTitle: "That did not work",
  scrollHint: "Scroll sideways to see more columns.",
  selectDate: "Select date",
  clearDate: "Clear date",
  previousMonth: "Previous month",
  nextMonth: "Next month",
  weekdays: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
  moreOptions: (shown: number, total: number) =>
    `Showing ${shown} of ${total}. Search to find more.`,
} as const;

/** Copy for sign-in, password reset, change password and the profile menu. */
export const AUTH_MESSAGES = {
  staffOnly: "Authorised staff only",
  email: "Email address",
  emailPlaceholder: "Enter your email",
  password: "Password",
  passwordPlaceholder: "Enter password",
  forgotLink: "Forgot password?",
  backToSignIn: "‹ Back to sign in",
  signInTitle: "Sign in to Admin",
  signInIntro: "Enter your admin email and password.",
  signIn: "Sign in",
  signingIn: "Signing in…",
  tryAgain: "Try again",
  tryLater: "Try again later",
  forgotTitle: "Forgot password?",
  forgotIntro: "Enter your admin email and we'll send a reset link.",
  sendLink: "Send reset link",
  sending: "Sending…",
  sentTitle: "Check your email",
  sentBack: "Back to sign in",
  resend: "Resend reset link",
  resent: "Reset link sent again",
  resetTitle: "Create a new password",
  resetIntro: "Enter a new password for your admin account.",
  resetFix: "Please correct the highlighted field.",
  newPassword: "New password",
  newPasswordPlaceholder: "Enter new password",
  confirmPassword: "Confirm password",
  confirmPlaceholder: "Re-enter new password",
  resetHint: "At least 8 characters with uppercase, lowercase, number and special character.",
  updatePassword: "Update password",
  updating: "Updating…",
  expiredTitle: "Reset link expired",
  expiredBody: "This password reset link is no longer valid.",
  requestNew: "Request new reset link",
  updatedTitle: "Password updated",
  signInAgain: "Sign in again",
  changeTitle: "Change password",
  changeIntro: (role: string) => `Update the password for your ${role} account.`,
  currentPassword: "Current password",
  confirmNewPassword: "Confirm new password",
  minimumHint: "At least 8 characters with uppercase, lowercase, number and special character.",
  cancel: "Cancel",
  accountMenu: "Account menu",
  viewWebsite: "View live website",
  logOut: "Log out",
  logOutTitle: "Log out?",
  logOutBody:
    "Are you sure you want to log out? You will need to sign in again to access the admin panel.",
  loggingOut: "Logging out…",
} as const;

/** The `message` of each auth API response; the screens show it as it arrives. */
export const AUTH_RESPONSES = {
  signedIn: "Signed in.",
  loggedOut: "You have been logged out.",
  resetLinkSent:
    "If this email is registered, we've sent a reset link. Check your inbox and spam folder.",
  passwordReset: "Your password has been changed. Sign in with your new password.",
  passwordChanged: "Your password has been changed. Sign in again with your new password.",
  invalidCredentials: "The email or password is incorrect. Please try again.",
  rateLimited: "Please try again later, or reset your password if needed.",
} as const;

/** Headings of the alerts on the auth screens; the body is the API's message. */
export const AUTH_ALERT_TITLES = {
  invalid: "Couldn't sign in",
  network: "Unable to connect",
  rateLimited: "Too many attempts",
  failed: "Something went wrong",
} as const;

/** Shown when the proxy sends an expired session to sign-in; no API call is involved. */
export const SESSION_EXPIRED_ALERT = {
  title: "Session expired",
  body: "For your security, sign in again to continue.",
} as const;

/** Field validation sentences. */
export const VALIDATION_MESSAGES = {
  bannerName: "Enter a banner name of up to 160 characters.",
  redirectUrl: "Enter a https:// link, a path such as /courses, or an anchor such as #contact.",
  endBeforeStart: "The end date cannot be before the start date.",
  photoTitle: "Enter a title of up to 120 characters.",
  altText: "Describe the photo in up to 200 characters.",
  photoType: "Use a PNG, JPG or WebP image.",
  photoSize: "Each photo must be 5 MB or smaller.",
  photoCount: "Upload at most 20 photos at a time.",
  videoLink: "Paste a YouTube video link.",
  videoTitle: "Enter a title of up to 100 characters.",
  startPassed: "Choose today or a later start date.",
  endPassed: "This end date has passed. Choose a later date or switch Active off.",
  imageRequired: "Add this image before publishing.",
  imageType: "Use a JPG or PNG image.",
  imageSize: "The image must be 1 MB or smaller.",
  email: "Enter a valid email address.",
  passwordRequired: "Password is required.",
  passwordShort: "Use at least 8 characters.",
  passwordLong: "Use at most 72 characters.",
  passwordLowercase: "Add a lowercase letter.",
  passwordUppercase: "Add an uppercase letter.",
  passwordDigit: "Add a number.",
  passwordSpecial: "Add a special character, for example @ # ! %.",
  passwordMismatch: "The passwords do not match.",
  passwordUnchanged: "Choose a password different from the current one.",
  passwordWeak: "This password is too weak. Choose a stronger one.",
  wrongPassword: "Current password is incorrect.",
  invalidRequest: "The request is not valid.",
  name: "Enter a name of 2 to 120 characters.",
  phone: "Enter a 10-digit mobile number.",
  targetYear: "Enter a year between 2000 and 2100.",
  noteRequired: "Write a note first.",
  noteLong: "This note is too long.",
  dateRequired: "Choose a date.",
  timeRequired: "Choose a time.",
  followUpPast: "Choose a date and time in the future.",
} as const;

/** Copy of the admin sidebar. */
export const NAV_MESSAGES = {
  label: "Admin sections",
  main: "Main",
  content: "Website content",
  dashboard: "Dashboard",
  leads: "Leads",
  courses: "Courses",
  batches: "Batches",
  banners: "Banners & Promotions",
  videos: "YouTube Videos",
  gallery: "Gallery",
  open: "Open menu",
  collapse: "Collapse sidebar",
  expand: "Expand sidebar",
  comingSoon: "This page is coming soon.",
} as const;

/** Copy of the video screens. */
export const VIDEOS_MESSAGES = {
  title: "YouTube videos",
  intro: "Videos of the homepage slider, newest first.",
  add: "Add Video",
  library: "Video library",
  searchPlaceholder: "Search videos",
  added: (day: string) => `Added ${day}`,
  unavailable: "Details unavailable",
  edit: "Edit",
  remove: (title: string) => `Delete ${title}`,
  visibleSwitch: (title: string) => `Show ${title} on the website`,
  active: "Active",
  hidden: "Hidden",
  noun: "videos",
  empty: "No videos match this search.",
  noneTitle: "No videos added yet",
  noneYet: "Add your first YouTube video to show it in the homepage slider.",
  resetFilters: "Clear search",
  loading: "Loading videos",
  addTitle: "Add YouTube video",
  addIntro: "Paste a link from the channel. The title, thumbnail and length are fetched for you.",
  editTitle: "Edit YouTube video",
  editIntro: "Update the link, title or visibility for this video.",
  link: "YouTube link",
  linkPlaceholder: "https://youtu.be/…",
  checking: "Checking the link…",
  fetched: "Details fetched from YouTube",
  titleField: "Title on the website",
  titleHint: (length: number) => `You can shorten the YouTube title · ${length}/100`,
  show: "Show on website",
  showHint: "Visible in the homepage YouTube slider",
  create: "Add video",
  save: "Save changes",
  saving: "Saving…",
  cancel: "Cancel",
  deleteVideo: "Delete video",
  deleteTitle: "Delete video?",
  deleteOne: (title: string) =>
    `“${title}” will be permanently removed from your website and video library.`,
  deleteNoteTitle: "Immediate website change",
  deleteWarnings: [
    "This video stops appearing in the homepage slider immediately",
    "This action cannot be undone",
  ],
  deleting: "Deleting…",
} as const;

/** Messages the video API sends back. */
export const VIDEO_RESPONSES = {
  found: "Video found.",
  created: "Video added.",
  saved: "Video saved.",
  shown: "Video is shown on the website.",
  hidden: "Video is hidden from the website.",
  deleted: "Video deleted.",
  notFound: "This video no longer exists.",
  alreadyAdded: "This video is already added.",
  notOnYouTube: "YouTube has no public video at this link.",
  unreachable: "Could not reach YouTube. Please try again.",
} as const;

export * from "./banners";
export * from "./courses";
export * from "./gallery";
export * from "./leads";
export * from "./batches";
export * from "./dashboard";
