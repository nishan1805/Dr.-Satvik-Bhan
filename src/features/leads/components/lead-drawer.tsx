"use client";

import { Skeleton, Button, buttonClasses, Icon, Select, Drawer } from "@/components";
import { LEAD_STATUSES, LEAD_STATUS_LABELS, type LeadStatus } from "@/constants/enum";
import { whatsappHref } from "@/constants/regex";
import { useLeadDetail } from "@/features/leads/hooks/use-leads";
import { formatDateTime } from "@/lib/date";
import { LEADS_MESSAGES } from "@/messages";
import type { LeadDetail } from "@/constants/schema";
import { LeadDetails } from "./lead-details";
import { LeadNotes } from "./lead-notes";
import { LeadStatusBadge } from "./lead-parts";

/** Shape of the drawer while its lead loads. */
function LeadDrawerSkeleton() {
  return (
    <div role="status" aria-label={LEADS_MESSAGES.loading} className="flex flex-col gap-3.5 p-4">
      <div className="flex gap-2">
        <Skeleton className="h-10 w-44" />
        <Skeleton className="h-10 w-32" />
      </div>
      <Skeleton className="h-11 w-full" />
      <div className="flex flex-col gap-4 rounded-lg border border-line-soft p-4">
        <Skeleton className="h-5 w-32" />
        {["w-20", "w-28", "w-16", "w-24"].map((width) => (
          <div key={width} className="flex flex-col gap-1.5">
            <Skeleton className={`h-3 ${width}`} />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
      <Skeleton className="h-28 w-full" />
    </div>
  );
}

const STATUSES = LEAD_STATUSES.map((value) => ({ value, label: LEAD_STATUS_LABELS[value] }));

function FollowUp({ lead, now }: { lead: LeadDetail; now: number }) {
  if (!lead.followUp) return null;
  const isDue = new Date(lead.followUp.at).getTime() < now;
  return (
    <section className="rounded-lg border border-line-soft p-4">
      <h3 className="text-sm font-semibold text-text">{LEADS_MESSAGES.followUp}</h3>
      <p className={`text-sm font-semibold ${isDue ? "text-danger" : "text-success"}`}>
        {formatDateTime(lead.followUp.at, now)}
      </p>
      {lead.followUp.note && <p className="text-xs text-muted">{lead.followUp.note}</p>}
    </section>
  );
}

/** Everything in the drawer under its title. */
function LeadDrawerBody({
  lead,
  now,
  isChanging,
  onStatus,
  onSchedule,
}: {
  lead: LeadDetail;
  now: number;
  isChanging: boolean;
  onStatus: (status: LeadStatus) => void;
  onSchedule: () => void;
}) {
  return (
    <div className="flex flex-col gap-3.5 p-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="medium" onClick={onSchedule}>
          <Icon name="calendar-clock" />
          {LEADS_MESSAGES.schedule}
        </Button>
        <a
          href={whatsappHref(lead.phone)}
          target="_blank"
          rel="noreferrer"
          className={buttonClasses("secondary", "medium")}
        >
          <Icon name="whatsapp" className="size-5" />
          {LEADS_MESSAGES.whatsapp}
        </a>
      </div>
      <Select
        label={LEADS_MESSAGES.leadStatus}
        options={STATUSES}
        value={lead.status}
        disabled={isChanging}
        onChange={(status) => onStatus(status as LeadStatus)}
      />
      <LeadDetails lead={lead} />
      <FollowUp lead={lead} now={now} />
      {lead.message && (
        <section className="rounded-lg bg-panel p-4">
          <h3 className="text-sm font-semibold text-text">{LEADS_MESSAGES.message}</h3>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-subtle">{lead.message}</p>
        </section>
      )}
      <LeadNotes lead={lead} now={now} />
    </div>
  );
}

/** Details of one lead, over the right side of the list. */
export function LeadDrawer({
  id,
  now,
  isChanging,
  onStatus,
  onSchedule,
  onClose,
}: {
  id: string;
  now: number;
  isChanging: boolean;
  onStatus: (lead: LeadDetail, status: LeadStatus) => void;
  onSchedule: (lead: LeadDetail) => void;
  onClose: () => void;
}) {
  const { lead, errorMessage } = useLeadDetail(id);
  const header = (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        {lead ? (
          <h2 className="text-xl font-semibold text-ink">{lead.fullName}</h2>
        ) : (
          <Skeleton className="h-7 w-40" />
        )}
        {lead && <LeadStatusBadge status={lead.status} />}
      </div>
      {lead && (
        <p className="text-sm text-muted">
          {LEADS_MESSAGES.received(formatDateTime(lead.receivedAt, now))}
        </p>
      )}
    </>
  );
  return (
    <Drawer
      label={lead?.fullName ?? LEADS_MESSAGES.view}
      header={header}
      footer={
        <Button variant="secondary" size="medium" onClick={onClose}>
          {LEADS_MESSAGES.close}
        </Button>
      }
      onClose={onClose}
    >
      {errorMessage && (
        <p role="alert" className="p-6 text-sm text-danger">
          {errorMessage}
        </p>
      )}
      {!lead && !errorMessage && <LeadDrawerSkeleton />}
      {lead && (
        <LeadDrawerBody
          lead={lead}
          now={now}
          isChanging={isChanging}
          onStatus={(status) => onStatus(lead, status)}
          onSchedule={() => onSchedule(lead)}
        />
      )}
    </Drawer>
  );
}
