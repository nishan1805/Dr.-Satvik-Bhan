import Link from "next/link";
import { buttonClasses, Card, EmptyState, Icon } from "@/components";
import { COURSE_MODE_LABELS, LEAD_STATUSES } from "@/constants/enum";
import { BATCHES_PATH, editBatchPath, leadsByStatusPath, NEW_BATCH_PATH } from "@/constants/paths";
import { LeadStatusBadge } from "@/features/leads/components/lead-parts";
import { formatDay } from "@/lib/date";
import { BATCHES_MESSAGES, DASHBOARD_MESSAGES } from "@/messages";
import type { Batch } from "@/modules/batches/batches.service";
import type { LeadCounts } from "@/modules/leads/leads.service";

const { batches: BATCHES, courses: COURSES, status: STATUS } = DASHBOARD_MESSAGES;

/** A heading link such as "See all". */
export const CardLink = ({ href, label }: { href: string; label: string }) => (
  <Link href={href} className="flex min-h-11 items-center text-sm font-medium text-brand-500">
    {label}
  </Link>
);

function NoBatches() {
  const add = (
    <Link href={NEW_BATCH_PATH} className={buttonClasses("secondary", "medium")}>
      <Icon name="plus" />
      {BATCHES.add}
    </Link>
  );
  return (
    <EmptyState icon="nav-batches" title={BATCHES.noneTitle} message={BATCHES.none} action={add} />
  );
}

export function UpcomingBatches({ batches }: { batches: Batch[] }) {
  return (
    <Card
      title={BATCHES.title}
      hint={BATCHES.hint}
      action={<CardLink href={BATCHES_PATH} label={BATCHES.seeAll} />}
    >
      {!batches.length && <NoBatches />}
      <ul className="flex flex-col gap-2">
        {batches.map((batch) => (
          <li key={batch.id}>
            <Link
              href={editBatchPath(batch.id)}
              className="flex flex-col gap-1 rounded-lg bg-panel p-3 hover:bg-brand-50"
            >
              <span className="text-sm font-medium text-ink">
                {batch.courseName ?? BATCHES_MESSAGES.courseDeleted} · {batch.name}
              </span>
              <span className="text-xs text-subtle">
                {BATCHES.starts(
                  batch.startDate ? formatDay(batch.startDate) : BATCHES_MESSAGES.tba,
                )}
                {" | "}
                {COURSE_MODE_LABELS[batch.mode]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Courses by enquiries, each with a bar as long as its share of the largest. */
export function CourseEnquiries({
  courses,
}: {
  courses: { courseId: string; name: string; total: number }[];
}) {
  const most = courses[0]?.total ?? 0;
  return (
    <Card title={COURSES.title} hint={COURSES.hint}>
      {!courses.length && <EmptyState icon="chart" message={COURSES.none} />}
      <ul className="flex flex-col gap-3">
        {courses.map((course) => (
          <li key={course.courseId} className="flex flex-col gap-1">
            <span className="flex justify-between gap-3 text-sm text-text">
              <span className="truncate">{course.name}</span>
              <b className="font-semibold">{course.total}</b>
            </span>
            <span aria-hidden className="h-2 rounded-r bg-neutral-soft">
              <span
                className="block h-full rounded-r bg-brand-500"
                style={{ width: `${(course.total / most) * 100}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function LeadStatusSummary({ counts }: { counts: LeadCounts }) {
  return (
    <Card title={STATUS.title} hint={STATUS.hint}>
      <ul className="flex flex-col divide-y divide-line-soft">
        {LEAD_STATUSES.map((status) => (
          <li key={status}>
            <Link
              href={leadsByStatusPath(status)}
              className="flex min-h-11 items-center justify-between gap-3 hover:bg-hover"
            >
              <LeadStatusBadge status={status} />
              <b className="text-sm font-semibold text-ink">{counts[status]}</b>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
