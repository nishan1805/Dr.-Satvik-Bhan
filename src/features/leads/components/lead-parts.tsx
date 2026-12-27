"use client";

import { StatusBadge, StatusMenuItems, type BadgeTone, Icon, useToast } from "@/components";
import { LEAD_STATUS_LABELS, type LeadStatus, LEAD_STATUSES } from "@/constants/enum";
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

/** The "Change status" block of a lead's menu. */
export function LeadStatusItems({
  current,
  onPick,
}: {
  current?: LeadStatus;
  onPick: (status: LeadStatus) => void;
}) {
  return (
    <StatusMenuItems
      label={LEADS_MESSAGES.changeStatus}
      statuses={LEAD_STATUSES}
      current={current}
      badge={(status) => <LeadStatusBadge status={status} />}
      onPick={onPick}
    />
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
