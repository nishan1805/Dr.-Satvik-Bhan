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
  /** The user has to confirm before the request can go through. */
  conflict: "CONFIRMATION_NEEDED",
} as const;

/** HTTP statuses used by handlers, services and the error wrapper. */
export const HTTP_STATUS = {
  ok: 200,
  badRequest: 400,
  unauthorized: 401,
  forbidden: 403,
  notFound: 404,
  conflict: 409,
  tooManyRequests: 429,
  internal: 500,
  unavailable: 503,
} as const;

/** Stages a lead moves through. Matches the `lead_status` database enum. */
export const LEAD_STATUSES = ["NEW", "CALLED", "FOLLOW_UP", "NOT_INTERESTED"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

/** Label shown for each lead status. */
export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "New",
  CALLED: "Called",
  FOLLOW_UP: "Follow-up",
  NOT_INTERESTED: "Not interested",
};

/** How a follow-up will happen. Matches the `follow_up_channel` database enum. */
export const FOLLOW_UP_CHANNELS = ["WHATSAPP", "CALL", "EMAIL"] as const;
export type FollowUpChannel = (typeof FOLLOW_UP_CHANNELS)[number];

/** Label shown for each follow-up channel. */
export const FOLLOW_UP_CHANNEL_LABELS: Record<FollowUpChannel, string> = {
  WHATSAPP: "WhatsApp",
  CALL: "Phone call",
  EMAIL: "Email",
};

/** Choices of the date filter. */
export const DATE_RANGES = ["7d", "30d", "month", "90d", "custom"] as const;
export type DateRange = (typeof DATE_RANGES)[number];

/** Label shown for each date filter choice. */
export const DATE_RANGE_LABELS: Record<DateRange, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  month: "This month",
  "90d": "Last 90 days",
  custom: "Custom range…",
};

/** Where a banner shows. Matches the `banner_placement` database enum. */
export const BANNER_PLACEMENTS = ["HERO", "PROMO", "POPUP"] as const;
export type BannerPlacement = (typeof BANNER_PLACEMENTS)[number];

export const BANNER_PLACEMENT_LABELS: Record<BannerPlacement, string> = {
  HERO: "Hero",
  PROMO: "Promo",
  POPUP: "Popup banner",
};

/** Worked out from the flags and dates; never stored. */
export const BANNER_STATUSES = ["ACTIVE", "SCHEDULED", "INACTIVE", "DRAFT"] as const;
export type BannerStatus = (typeof BANNER_STATUSES)[number];

export const BANNER_STATUS_LABELS: Record<BannerStatus, string> = {
  ACTIVE: "Active",
  SCHEDULED: "Scheduled",
  INACTIVE: "Inactive",
  DRAFT: "Draft",
};

/** Short name of an image type, as shown beside a file. */
export const IMAGE_TYPE_LABELS: Record<string, string> = {
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/webp": "WebP",
};

/** Matches the `course_category` database enum. */
export const COURSE_CATEGORIES = [
  "PRELIMS_MAINS",
  "PRELIMS_MAINS_INTERVIEW",
  "MAINS_INTERVIEW",
  "GS_MODULE",
  "OPTIONAL_SUBJECT",
] as const;
export type CourseCategory = (typeof COURSE_CATEGORIES)[number];

export const COURSE_CATEGORY_LABELS: Record<CourseCategory, string> = {
  PRELIMS_MAINS: "Prelims + Mains",
  PRELIMS_MAINS_INTERVIEW: "Prelims + Mains + Interview",
  MAINS_INTERVIEW: "Mains + Interview",
  GS_MODULE: "GS Module",
  OPTIONAL_SUBJECT: "Optional Subject",
};

/** Matches the `delivery_mode` database enum. A course can have several; a batch has one. */
export const COURSE_MODES = ["ONLINE", "OFFLINE", "HYBRID"] as const;
export type CourseMode = (typeof COURSE_MODES)[number];

export const COURSE_MODE_LABELS: Record<CourseMode, string> = {
  ONLINE: "Online",
  OFFLINE: "Offline",
  HYBRID: "Hybrid",
};

/** Matches the `course_language` database enum. */
export const COURSE_LANGUAGES = ["ENGLISH", "HINGLISH", "HINDI"] as const;
export type CourseLanguage = (typeof COURSE_LANGUAGES)[number];

export const COURSE_LANGUAGE_LABELS: Record<CourseLanguage, string> = {
  ENGLISH: "English",
  HINGLISH: "Bilingual (Hinglish)",
  HINDI: "Hindi",
};

/** Matches the `student_type` database enum. */
export const STUDENT_TYPES = ["ALL", "BEGINNERS", "PROFESSIONALS", "REPEATERS"] as const;
export type StudentType = (typeof STUDENT_TYPES)[number];

export const STUDENT_TYPE_LABELS: Record<StudentType, string> = {
  ALL: "All Aspirants",
  BEGINNERS: "Beginners (First Attempt)",
  PROFESSIONALS: "Working Professionals",
  REPEATERS: "Repeaters / Mains Ready",
};

/** Matches the `course_status` database enum, in the order of the list tabs. */
export const COURSE_STATUSES = ["PUBLISHED", "UPCOMING", "DRAFT", "CLOSED"] as const;
export type CourseStatus = (typeof COURSE_STATUSES)[number];

export const COURSE_STATUS_LABELS: Record<CourseStatus, string> = {
  PUBLISHED: "Published",
  UPCOMING: "Upcoming",
  DRAFT: "Draft",
  CLOSED: "Closed",
};

/** The things a course has many of. */
export const COURSE_ITEM_KINDS = ["modules", "lectures", "features", "faqs"] as const;
export type CourseItemKind = (typeof COURSE_ITEM_KINDS)[number];
/** The two kinds that are shared between courses, so they are ticked rather than owned. */
export type SharedItemKind = "features" | "faqs";

/** Matches the `batch_status` database enum, in the order of the list tabs. */
export const BATCH_STATUSES = ["OPEN", "UPCOMING", "CLOSED"] as const;
export type BatchStatus = (typeof BATCH_STATUSES)[number];

export const BATCH_STATUS_LABELS: Record<BatchStatus, string> = {
  OPEN: "Open",
  UPCOMING: "Upcoming",
  CLOSED: "Closed",
};

/** Matches the `weekday` database enum, Monday first. */
export const WEEKDAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  MON: "Mon",
  TUE: "Tue",
  WED: "Wed",
  THU: "Thu",
  FRI: "Fri",
  SAT: "Sat",
  SUN: "Sun",
};

/** Matches the `live_class_access` database enum. */
export const LIVE_CLASS_ACCESS = ["LIVE_RECORDED", "LIVE", "RECORDED"] as const;
export type LiveClassAccess = (typeof LIVE_CLASS_ACCESS)[number];

export const LIVE_CLASS_ACCESS_LABELS: Record<LiveClassAccess, string> = {
  LIVE_RECORDED: "Live + Recorded",
  LIVE: "Live only",
  RECORDED: "Recorded only",
};

/** Ranges of the dashboard's enquiry trend. */
export const TREND_RANGES = ["7d", "30d", "custom"] as const;
export type TrendRange = (typeof TREND_RANGES)[number];

export const TREND_RANGE_LABELS: Record<TrendRange, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  custom: "Custom",
};
