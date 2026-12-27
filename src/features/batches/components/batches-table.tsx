import Link from "next/link";
import {
  DropdownMenu,
  Icon,
  MENU_ITEM_CLASS,
  StatusBadge,
  StatusMenuItems,
  type BadgeTone,
  type Column,
} from "@/components";
import {
  BATCH_STATUSES,
  BATCH_STATUS_LABELS,
  COURSE_MODE_LABELS,
  type BatchStatus,
} from "@/constants/enum";
import { editBatchPath } from "@/constants/paths";
import { formatDay, formatTimeRange, formatWeekdays } from "@/lib/date";
import { formatRupees } from "@/lib/utils";
import { BATCHES_MESSAGES as TEXT } from "@/messages";
import type { Batch } from "@/modules/batches/batches.service";

const { columns: HEAD } = TEXT;

const STATUS_TONES: Record<BatchStatus, BadgeTone> = {
  OPEN: "success",
  UPCOMING: "info",
  CLOSED: "neutral",
};

export type BatchActions = {
  setStatus: (batch: Batch, status: BatchStatus) => void;
  duplicate: (batch: Batch) => void;
  remove: (batch: Batch) => void;
};

const badge = (status: BatchStatus) => (
  <StatusBadge tone={STATUS_TONES[status]} label={BATCH_STATUS_LABELS[status]} />
);

function RowMenuItems({
  batch,
  actions,
  close,
}: {
  batch: Batch;
  actions: BatchActions;
  close: () => void;
}) {
  const run = (action: () => void) => () => {
    close();
    action();
  };
  return (
    <>
      <Link role="menuitem" href={editBatchPath(batch.id)} className={MENU_ITEM_CLASS}>
        <Icon name="edit" className="size-4" />
        {TEXT.edit}
      </Link>
      <button
        type="button"
        role="menuitem"
        className={MENU_ITEM_CLASS}
        onClick={run(() => actions.duplicate(batch))}
      >
        <Icon name="copy" className="size-4" />
        {TEXT.duplicate}
      </button>
      <StatusMenuItems
        label={TEXT.changeStatus}
        statuses={BATCH_STATUSES}
        current={batch.status}
        badge={badge}
        onPick={(status) => {
          close();
          if (status !== batch.status) actions.setStatus(batch, status);
        }}
      />
      <button
        type="button"
        role="menuitem"
        className={`${MENU_ITEM_CLASS} text-danger`}
        onClick={run(() => actions.remove(batch))}
      >
        <Icon name="trash" className="size-4" />
        {TEXT.delete}
      </button>
    </>
  );
}

function RowMenu({ batch, actions }: { batch: Batch; actions: BatchActions }) {
  return (
    <DropdownMenu
      label={TEXT.actionsFor(batch.name)}
      trigger={
        <span className="flex size-11 items-center justify-center text-subtle sm:size-8">
          <Icon name="more" />
        </span>
      }
    >
      {(close) => <RowMenuItems batch={batch} actions={actions} close={close} />}
    </DropdownMenu>
  );
}

/** Two lines in one cell: the value and a smaller note under it. */
function Stacked({ main, note }: { main: string; note?: string }) {
  return (
    <span className="flex flex-col whitespace-nowrap">
      <span>{main}</span>
      {note && <span className="text-xs text-subtle">{note}</span>}
    </span>
  );
}

const nameColumn: Column<Batch> = {
  key: "batch",
  header: HEAD.batch,
  cell: (row) => (
    <Link
      href={editBatchPath(row.id)}
      className="flex min-h-11 w-52 flex-col justify-center whitespace-normal"
    >
      <span className="font-semibold text-ink">{row.courseName ?? TEXT.courseDeleted}</span>
      <span className="text-xs text-subtle">{row.name}</span>
    </Link>
  ),
};

const detailColumns: Column<Batch>[] = [
  {
    key: "starts",
    header: HEAD.starts,
    cell: (row) => <Stacked main={row.startDate ? formatDay(row.startDate) : TEXT.tba} />,
  },
  {
    key: "timing",
    header: HEAD.timing,
    cell: (row) => (
      <Stacked
        main={formatTimeRange(row.classStartTime, row.classEndTime) || TEXT.tba}
        note={formatWeekdays(row.classDays)}
      />
    ),
  },
  { key: "mode", header: HEAD.mode, cell: (row) => COURSE_MODE_LABELS[row.mode] },
  {
    key: "status",
    header: HEAD.status,
    cell: (row) => (
      <span className="flex items-center gap-1.5">
        {badge(row.status)}
        {!row.isVisible && <StatusBadge tone="caution" label={TEXT.hidden} />}
      </span>
    ),
  },
  {
    key: "fee",
    header: HEAD.fee,
    cell: (row) => <Stacked main={row.feeInr === null ? TEXT.feeTba : formatRupees(row.feeInr)} />,
  },
];

/** What each column of the batches table shows. */
export function batchColumns(actions: BatchActions, firstNumber: number): Column<Batch>[] {
  return [
    { key: "serial", header: HEAD.serial, cell: (_batch, index) => firstNumber + index },
    nameColumn,
    ...detailColumns,
    {
      key: "actions",
      header: HEAD.actions,
      isHeaderHidden: true,
      cell: (row) => <RowMenu batch={row} actions={actions} />,
    },
  ];
}
