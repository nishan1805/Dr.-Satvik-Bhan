// The batches list, one batch's form and the row actions.
import { BATCH_LIMITS, DASHBOARD_LIMITS } from "@/constants";
import { BATCH_STATUSES, ERROR_CODES, HTTP_STATUS, type BatchStatus } from "@/constants/enum";
import { toLikePattern } from "@/constants/regex";
import type { BatchInput, BatchListQuery, BatchRow } from "@/constants/schema-batches";
import { AppError } from "@/lib/errors";
import { clampPage, pageRange } from "@/lib/utils";
import { BATCH_RESPONSES, BATCH_VALIDATION } from "@/messages";
import { getCourseTerms } from "@/modules/courses/courses.service";
import * as repository from "./batches.repository";

const notFound = () =>
  new AppError(ERROR_CODES.notFound, BATCH_RESPONSES.notFound, HTTP_STATUS.notFound);

const invalidField = (field: string, message: string) =>
  new AppError(ERROR_CODES.validation, message, HTTP_STATUS.badRequest, { [field]: message });

// The database sends "07:00:00"; the screens exchange "07:00".
const toClock = (time: string | null) => time?.slice(0, 5) ?? null;

const toBatch = (row: BatchRow) => ({
  id: row.id,
  courseId: row.course_id,
  courseName: row.course_name,
  name: row.name,
  startDate: row.start_date,
  classDays: row.class_days,
  classStartTime: toClock(row.class_start_time),
  classEndTime: toClock(row.class_end_time),
  mode: row.mode,
  feeInr: row.fee_inr,
  originalFeeInr: row.original_fee_inr,
  venue: row.venue,
  liveClassAccess: row.live_class_access,
  status: row.status,
  isVisible: row.is_visible,
  showOnUpcoming: row.show_on_upcoming,
});

export type Batch = ReturnType<typeof toBatch>;
export type BatchCounts = Record<BatchStatus | "ALL", number>;
export type BatchPage = {
  batches: Batch[];
  counts: BatchCounts;
  total: number;
  page: number;
  pageSize: number;
};

/** One page of the list with the counts for its tabs. */
export async function listBatches(query: BatchListQuery): Promise<BatchPage> {
  const { q, pageSize, ...rest } = query;
  const filters = { ...rest, pattern: toLikePattern(q) };
  const [rows, requested] = await Promise.all([
    repository.countBatches(filters),
    repository.findBatches(filters, pageRange(query.page, pageSize)),
  ]);
  const counts = { ALL: 0 } as BatchCounts;
  BATCH_STATUSES.forEach((status) => (counts[status] = 0));
  for (const row of rows) {
    counts[row.status] = row.total;
    counts.ALL += row.total;
  }
  const total = query.status ? counts[query.status] : counts.ALL;
  const page = clampPage(query.page, total, pageSize);
  const isRequested = page === query.page || !total;
  const shown = isRequested
    ? requested
    : await repository.findBatches(filters, pageRange(page, pageSize));
  return { batches: shown.map(toBatch), counts, total, page, pageSize };
}

async function requireBatch(id: string): Promise<BatchRow> {
  const row = await repository.findBatch(id);
  if (!row) throw notFound();
  return row;
}

/** One batch for the edit screen. */
export async function getBatch(id: string): Promise<Batch> {
  return toBatch(await requireBatch(id));
}

/** The course must exist and offer the mode; a batch may keep the mode it already has. */
async function checkCourse(input: BatchInput, saved?: BatchRow): Promise<void> {
  const course = await getCourseTerms(input.courseId);
  if (!course) throw invalidField("courseId", BATCH_VALIDATION.course);
  const isKept = saved?.course_id === input.courseId && saved.mode === input.mode;
  if (!isKept && !course.modes.some(({ mode }) => mode === input.mode)) {
    throw invalidField("mode", BATCH_VALIDATION.modeNotOffered);
  }
}

const toColumns = (input: BatchInput, adminId: string) => ({
  course_id: input.courseId,
  name: input.name,
  start_date: input.startDate,
  class_days: input.classDays,
  class_start_time: input.classStartTime,
  class_end_time: input.classEndTime,
  mode: input.mode,
  fee_inr: input.feeInr,
  original_fee_inr: input.originalFeeInr,
  // An online batch has no venue, whatever was typed before the mode changed.
  venue: input.mode === "ONLINE" ? null : input.venue,
  live_class_access: input.liveClassAccess,
  status: input.status,
  is_visible: input.isVisible,
  show_on_upcoming: input.showOnUpcoming,
  updated_by: adminId,
});

export async function createBatch(input: BatchInput, adminId: string): Promise<void> {
  await checkCourse(input);
  await repository.insertBatch({ ...toColumns(input, adminId), created_by: adminId });
}

export async function updateBatch(id: string, input: BatchInput, adminId: string): Promise<void> {
  await checkCourse(input, await requireBatch(id));
  if (!(await repository.updateBatch(id, toColumns(input, adminId)))) throw notFound();
}

/** Open, upcoming or closed. Returns the message to show. */
export async function changeBatchStatus(
  id: string,
  status: BatchStatus,
  adminId: string,
): Promise<string> {
  if (!(await repository.updateBatch(id, { status, updated_by: adminId }))) throw notFound();
  return BATCH_RESPONSES[status.toLowerCase() as Lowercase<BatchStatus>];
}

/** A hidden, upcoming copy, so it is not shown before its dates are changed. */
export async function duplicateBatch(id: string, adminId: string): Promise<void> {
  const row = await requireBatch(id);
  await repository.insertBatch({
    ...row,
    // Left out of the insert: the database gives the id, and the name of the course is not a column.
    id: undefined,
    course_name: undefined,
    name: `Copy of ${row.name}`.slice(0, BATCH_LIMITS.name),
    status: "UPCOMING",
    is_visible: false,
    created_by: adminId,
    updated_by: adminId,
  });
}

export async function removeBatch(id: string): Promise<void> {
  if (!(await repository.deleteBatch(id))) throw notFound();
}

/** Visible batches that are open and upcoming. */
export async function countActiveBatches(): Promise<{ open: number; upcoming: number }> {
  const [open, upcoming] = await Promise.all([
    repository.countVisibleBatches("OPEN"),
    repository.countVisibleBatches("UPCOMING"),
  ]);
  return { open, upcoming };
}

/** The next batches to start. */
export async function listUpcomingBatches(today: string): Promise<Batch[]> {
  const rows = await repository.findUpcomingBatches(today, DASHBOARD_LIMITS.upcomingBatches);
  return rows.map(toBatch);
}

/** Batches still marked Upcoming after their start date: the first few and how many. */
export async function listStartedBatches(today: string) {
  const limit = DASHBOARD_LIMITS.attentionBatches;
  const { rows, total } = await repository.findStartedBatches(today, limit);
  return { batches: rows.map(toBatch), total };
}
