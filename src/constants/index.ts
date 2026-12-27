/** First page number in every list endpoint. */
export const FIRST_PAGE_NUMBER = 1;

/** Smallest page size a client may request. */
export const MIN_PAGE_SIZE = 1;

/** Page size used when a client does not request one. */
export const DEFAULT_PAGE_SIZE = 10;

/** Page sizes a list screen offers. */
export const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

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

/** Options a dropdown filled from the API shows at once (code-rules 9.3). */
export const DROPDOWN_PAGE_SIZE = 10;

/** Pause after typing before a search is sent. */
export const SEARCH_DEBOUNCE_MS = 300;

/** Longest search text accepted. */
export const SEARCH_MAX_LENGTH = 100;

/** Most rows one bulk action may touch: the largest page a list can show. */
export const BULK_MAX_IDS = 50;

/** Field limits of a lead; they match the checks in the database. */
export const LEAD_LIMITS = {
  name: { min: 2, max: 120 },
  email: { max: 254 },
  targetYear: { min: 2000, max: 2100 },
  note: { max: 1000 },
  followUpNote: { max: 500 },
} as const;

/** Notes shown before "View all". */
export const NOTES_PREVIEW_COUNT = 3;

/** The institute works in Indian time. */
export const TIME_ZONE = "Asia/Kolkata";
export const TIME_ZONE_OFFSET = "+05:30";

/** Country code of every lead's mobile number. */
export const DIAL_CODE = "+91";

/** How long a toast stays on screen. */
export const TOAST_DURATION_MS = 4000;

/** TanStack Query keys. */
export const QUERY_KEYS = {
  lead: "lead",
  courseOptions: "course-options",
  courseTerms: "course-terms",
  videoLookup: "video-lookup",
  attention: "attention",
} as const;

/** Field limits of a banner; they match the checks in the database. */
export const BANNER_LIMITS = { name: 160, redirectUrl: 500 } as const;

/** Banner images; the storage bucket enforces the same size and types. */
export const IMAGE_UPLOAD = {
  maxBytes: 1_048_576,
  types: ["image/jpeg", "image/png"],
} as const;

/** Width and height each placement is designed for. */
export const BANNER_IMAGE_SIZES = {
  HERO: { desktop: "1440 × 480", mobile: "780 × 600" },
  PROMO: { desktop: "1440 × 480", mobile: "780 × 600" },
  POPUP: { desktop: "640 × 480", mobile: "360 × 420" },
} as const;

/** Storage bucket of banner images. */
export const BANNER_BUCKET = "banners";

/** A cross-site page cannot send this header without permission, which is never given. */
export const FORM_REQUEST_HEADER = "x-requested-with";
export const FORM_REQUEST_VALUE = "fetch";

/** Longest title and link of a video; they match the checks in the database. */
export const VIDEO_LIMITS = { title: 100, url: 500 } as const;

/** How long details read from YouTube are reused. */
export const YOUTUBE_CACHE_SECONDS = 3600;
export const YOUTUBE_API_URL = "https://www.googleapis.com/youtube/v3/videos";
export const YOUTUBE_OEMBED_URL = "https://www.youtube.com/oembed";
export const YOUTUBE_THUMBNAIL_URL = "https://i.ytimg.com/vi";

/** Gallery photos; the storage bucket enforces the same size and types. */
export const GALLERY_UPLOAD = {
  maxBytes: 5_242_880,
  types: ["image/jpeg", "image/png", "image/webp"],
  /** Photos sent in one go. */
  maxFiles: 20,
} as const;
export const GALLERY_LIMITS = { title: 120, altText: 200, fileName: 200 } as const;
export const GALLERY_BUCKET = "gallery";

/** Field limits of a course and its content; they match the checks in the database. */
export const COURSE_LIMITS = {
  name: 160,
  duration: 60,
  shortDescription: 160,
  longDescription: 1200,
  fee: 9_999_999,
  url: 500,
  slug: 80,
  pageTitle: 160,
  itemTitle: 160,
  topics: 1000,
  lectureCount: 1000,
  estimatedDuration: 60,
  topicTag: 60,
  featureTitle: 120,
  featureNote: 200,
  question: 300,
  answer: 2000,
  fileName: 200,
} as const;

/** Course files; the storage bucket enforces the types and the larger size. */
export const COURSE_UPLOADS = {
  thumbnail: { maxBytes: 1_048_576, types: ["image/jpeg", "image/png"] },
  brochure: { maxBytes: 10_485_760, types: ["application/pdf"] },
} as const;
export type CourseFileKind = keyof typeof COURSE_UPLOADS;
export const COURSE_BUCKET = "courses";

/** Target years offered: this year and `ahead` more; the list filter also looks `past` back. */
export const TARGET_YEARS = { ahead: 3, past: 2 } as const;

/** Sites a free preview lecture may be on, subdomains included. */
export const LECTURE_HOSTS = ["upclass.in", "youtube.com", "youtu.be"] as const;

/** Where a course page lives on the website, before its slug. */
export const WEBSITE_COURSE_PATH = "/courses/";

/** Field limits of a batch; they match the checks in the database. */
export const BATCH_LIMITS = { name: 120, venue: 300 } as const;

/** How much each dashboard widget shows, and when something needs attention. */
export const DASHBOARD_LIMITS = {
  followUps: 5,
  recentLeads: 4,
  upcomingBatches: 3,
  topCourses: 5,
  attentionBatches: 5,
  /** Days counted by the course and status widgets. */
  periodDays: 30,
  maxTrendDays: 90,
  staleLeadDays: 2,
  bannerEndingDays: 3,
} as const;

/** Most rows the "export recent leads" file holds. */
export const LEAD_EXPORT = { days: 30, maxRows: 1000 } as const;
