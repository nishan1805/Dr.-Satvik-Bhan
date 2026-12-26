"use client";

import {
  StatusBadge,
  type BadgeTone,
  Icon,
  MENU_ITEM_CLASS,
  useToast,
  Alert,
  SearchSelect,
} from "@/components";
import { LEAD_STATUS_LABELS, type LeadStatus, LEAD_STATUSES } from "@/constants/enum";
import { useCourseOptions } from "@/features/leads/hooks/use-leads";
import { LEADS_MESSAGES } from "@/messages";

const STATUS_LOOK: Record<LeadStatus, { tone: BadgeTone; icon: string }> = {
  NEW: { tone: "info", icon: "user-plus" },
  CALLED: { tone: "neutral", icon: "phone-call" },
  FOLLOW_UP: { tone: "warning", icon: "calendar-clock" },
  NOT_INTERESTED: { tone: "danger", icon: "user-x" },
};

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  return <StatusBadge {...STATUS_LOOK[status]} label={LEAD_STATUS_LABELS[status]} />;
}

/** The highlighted "Change status" block of a menu. `current` is marked when one lead is meant. */
export function StatusMenuItems({
  current,
  onPick,
}: {
  current?: LeadStatus;
  onPick: (status: LeadStatus) => void;
}) {
  return (
    <div
      role="group"
      aria-label={LEADS_MESSAGES.changeStatus}
      className="my-1 flex flex-col gap-0.5 rounded-lg border border-brand-500/25 bg-brand-50 p-1"
    >
      <p className="px-2 pb-0.5 pt-1 text-[11px] font-semibold uppercase tracking-wide text-brand-700">
        {LEADS_MESSAGES.changeStatus}
      </p>
      {LEAD_STATUSES.map((status) => (
        <button
          key={status}
          type="button"
          role={current ? "menuitemradio" : "menuitem"}
          aria-checked={current ? status === current : undefined}
          className={`${MENU_ITEM_CLASS} justify-between focus-visible:ring-1 focus-visible:ring-brand-500 ${status === current ? "bg-white shadow-sm" : ""}`}
          onClick={() => onPick(status)}
        >
          <LeadStatusBadge status={status} />
          {status === current && <Icon name="check" className="size-3.5 text-brand-500" />}
        </button>
      ))}
    </div>
  );
}

/** Copies text and says so. */
export function useCopy() {
  const toast = useToast();
  return (text: string, done: string) =>
    navigator.clipboard.writeText(text).then(
      () => toast(done),
      () => toast(LEADS_MESSAGES.copyFailed, "error"),
    );
}

export function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
  const copy = useCopy();
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => copy(text, done)}
      className="flex size-11 shrink-0 items-center justify-center rounded-md text-subtle hover:bg-hover sm:size-8"
    >
      <Icon name="copy" className="size-3.5" />
    </button>
  );
}

/** The server's message above a form. */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return <Alert tone="error" title={LEADS_MESSAGES.errorTitle} body={message} />;
}

export type ChosenCourse = { id: string; name: string };

/** The course dropdown, used by the list filter and the edit form. */
export function CourseSelect({
  variant,
  label,
  emptyLabel,
  selected,
  error,
  onSelect,
}: {
  variant: "filter" | "field";
  label: string;
  emptyLabel: string;
  selected: ChosenCourse | null;
  error?: string;
  onSelect: (course: ChosenCourse | null) => void;
}) {
  const state = useCourseOptions();
  const courses = state.courses.map((course) => ({
    value: course.id,
    label: course.name,
    meta: String(course.leadCount),
  }));
  // "No choice" is offered only while nothing is being searched for.
  const options = state.search ? courses : [{ value: "", label: emptyLabel }, ...courses];
  return (
    <SearchSelect
      variant={variant}
      label={label}
      valueLabel={selected?.name ?? emptyLabel}
      selected={selected?.id ?? ""}
      error={error}
      isOpen={state.isOpen}
      onOpenChange={state.onOpenChange}
      options={options}
      total={state.total}
      search={state.search}
      onSearch={state.setSearch}
      searchPlaceholder={LEADS_MESSAGES.searchCourses}
      isLoading={state.isLoading}
      loadError={state.error}
      onSelect={(option) =>
        onSelect(option.value ? { id: option.value, name: option.label } : null)
      }
    />
  );
}
