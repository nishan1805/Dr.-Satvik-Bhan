import Image from "next/image";
import Link from "next/link";
import {
  DropdownMenu,
  Icon,
  MENU_ITEM_CLASS,
  StatusBadge,
  StatusMenuItems,
  Toggle,
  type BadgeTone,
  type Column,
} from "@/components";
import {
  COURSE_CATEGORY_LABELS,
  COURSE_LANGUAGE_LABELS,
  COURSE_STATUSES,
  COURSE_STATUS_LABELS,
  STUDENT_TYPE_LABELS,
  type CourseStatus,
} from "@/constants/enum";
import { editCoursePath } from "@/constants/paths";
import { formatRupees, toModeNames } from "@/lib/utils";
import { COURSES_MESSAGES as TEXT } from "@/messages";
import type { CourseSummary } from "@/modules/courses/courses.service";

const { columns: HEAD } = TEXT;

export const STATUS_TONES: Record<CourseStatus, BadgeTone> = {
  PUBLISHED: "success",
  UPCOMING: "info",
  DRAFT: "caution",
  CLOSED: "neutral",
};

export type CourseActions = {
  setStatus: (course: CourseSummary, status: CourseStatus) => void;
  setVisible: (course: CourseSummary, isVisible: boolean) => void;
  duplicate: (course: CourseSummary) => void;
  remove: (course: CourseSummary) => void;
};

function RowMenuItems({
  course,
  actions,
  close,
}: {
  course: CourseSummary;
  actions: CourseActions;
  close: () => void;
}) {
  return (
    <>
      <Link role="menuitem" href={editCoursePath(course.id)} className={MENU_ITEM_CLASS}>
        <Icon name="edit" className="size-4" />
        {TEXT.edit}
      </Link>
      <button
        type="button"
        role="menuitem"
        className={MENU_ITEM_CLASS}
        onClick={() => {
          close();
          actions.duplicate(course);
        }}
      >
        <Icon name="copy" className="size-4" />
        {TEXT.duplicate}
      </button>
      <StatusMenuItems
        label={TEXT.changeStatus}
        statuses={COURSE_STATUSES}
        current={course.status}
        badge={(status) => (
          <StatusBadge tone={STATUS_TONES[status]} label={COURSE_STATUS_LABELS[status]} />
        )}
        onPick={(status) => {
          close();
          if (status !== course.status) actions.setStatus(course, status);
        }}
      />
      <button
        type="button"
        role="menuitem"
        className={`${MENU_ITEM_CLASS} text-danger`}
        onClick={() => {
          close();
          actions.remove(course);
        }}
      >
        <Icon name="trash" className="size-4" />
        {TEXT.delete}
      </button>
    </>
  );
}

function RowMenu({ course, actions }: { course: CourseSummary; actions: CourseActions }) {
  return (
    <DropdownMenu
      label={TEXT.actionsFor(course.name)}
      trigger={
        <span className="flex size-11 items-center justify-center text-subtle sm:size-8">
          <Icon name="more" />
        </span>
      }
    >
      {(close) => <RowMenuItems course={course} actions={actions} close={close} />}
    </DropdownMenu>
  );
}

function CourseCell({ course }: { course: CourseSummary }) {
  return (
    <Link href={editCoursePath(course.id)} className="flex min-h-11 items-center gap-3">
      {course.thumbnailUrl ? (
        <Image
          src={course.thumbnailUrl}
          alt=""
          width={56}
          height={34}
          className="h-[34px] w-14 shrink-0 rounded-md object-cover"
        />
      ) : (
        <span className="h-[34px] w-14 shrink-0 rounded-md bg-neutral-soft" />
      )}
      <span className="flex w-44 flex-col whitespace-normal xl:w-52">
        <span className="font-semibold text-ink">{course.name}</span>
        {course.category && (
          <span className="text-xs text-subtle">{COURSE_CATEGORY_LABELS[course.category]}</span>
        )}
      </span>
    </Link>
  );
}

/** One fee per mode, in the order the modes are listed: "₹22,000 / ₹28,000". */
const fee = ({ isFeeTba, modes }: CourseSummary) => {
  if (isFeeTba) return TEXT.feeTba;
  if (modes.every(({ feeInr }) => feeInr === null)) return TEXT.none;
  return modes
    .map(({ feeInr }) => (feeInr === null ? TEXT.none : formatRupees(feeInr)))
    .join(" / ");
};

const detailColumns: Column<CourseSummary>[] = [
  { key: "years", header: HEAD.years, cell: (row) => row.targetYears.join(", ") || TEXT.none },
  { key: "duration", header: HEAD.duration, cell: (row) => row.durationLabel ?? TEXT.none },
  {
    key: "mode",
    header: HEAD.mode,
    cell: (row) => toModeNames(row.modes) || TEXT.none,
  },
  {
    key: "language",
    header: HEAD.language,
    cell: (row) => (row.language ? COURSE_LANGUAGE_LABELS[row.language] : TEXT.none),
  },
  {
    key: "student",
    header: HEAD.student,
    cell: (row) => (row.studentType ? STUDENT_TYPE_LABELS[row.studentType] : TEXT.none),
  },
  {
    key: "fee",
    header: HEAD.fee,
    cell: (row) => <span className="whitespace-nowrap">{fee(row)}</span>,
  },
  { key: "batches", header: HEAD.batches, cell: (row) => row.batchCount },
  {
    key: "status",
    header: HEAD.status,
    cell: (row) => (
      <StatusBadge tone={STATUS_TONES[row.status]} label={COURSE_STATUS_LABELS[row.status]} />
    ),
  },
];

/** What each column of the courses table shows. */
export function courseColumns(
  actions: CourseActions,
  firstNumber: number,
  isChanging: boolean,
): Column<CourseSummary>[] {
  return [
    { key: "serial", header: HEAD.serial, cell: (_course, index) => firstNumber + index },
    { key: "course", header: HEAD.course, cell: (row) => <CourseCell course={row} /> },
    ...detailColumns,
    {
      key: "visible",
      header: HEAD.visible,
      cell: (row) => (
        <Toggle
          label={TEXT.visibleFor(row.name)}
          isOn={row.isVisible}
          disabled={isChanging}
          onChange={(next) => actions.setVisible(row, next)}
        />
      ),
    },
    {
      key: "actions",
      header: HEAD.actions,
      isHeaderHidden: true,
      cell: (row) => <RowMenu course={row} actions={actions} />,
    },
  ];
}
