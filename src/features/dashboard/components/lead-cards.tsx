"use client";

import { Card, DataTable, EmptyState, Icon } from "@/components";
import { FOLLOW_UP_CHANNEL_LABELS } from "@/constants/enum";
import { LEADS_PATH, leadsReceivedPath } from "@/constants/paths";
import type { Lead } from "@/constants/schema";
import { formatPhone, whatsappHref } from "@/constants/regex";
import { LeadOverlays, useLeadRowActions } from "@/features/leads/components/lead-overlays";
import { leadColumns } from "@/features/leads/components/leads-table";
import { formatDateTime } from "@/lib/date";
import { DASHBOARD_MESSAGES, LEADS_MESSAGES } from "@/messages";
import type { DueFollowUp } from "@/modules/leads/leads.service";
import { CardLink } from "./info-cards";

const { followUps: FOLLOW_UPS, recent: RECENT } = DASHBOARD_MESSAGES;

function FollowUpRow({
  lead,
  now,
  onOpen,
}: {
  lead: DueFollowUp;
  now: number;
  onOpen: () => void;
}) {
  const isOverdue = new Date(lead.dueAt).getTime() < now;
  return (
    <li className="flex items-center gap-3 border-t border-line-soft py-2 first:border-t-0">
      <button type="button" onClick={onOpen} className="flex min-h-11 flex-1 flex-col text-left">
        <span className="text-sm font-semibold text-ink">{lead.fullName}</span>
        <span className="text-xs text-subtle">
          {formatPhone(lead.phone)}
          {lead.channel && ` · ${FOLLOW_UP_CHANNEL_LABELS[lead.channel]}`}
          {lead.followUpNote && ` · ${lead.followUpNote}`}
        </span>
      </button>
      <span className={`text-right text-xs ${isOverdue ? "text-danger" : "text-text"}`}>
        {formatDateTime(lead.dueAt, now)}
        {isOverdue && <span className="block font-semibold">{FOLLOW_UPS.overdue}</span>}
      </span>
      <a
        href={whatsappHref(lead.phone)}
        target="_blank"
        rel="noreferrer"
        aria-label={LEADS_MESSAGES.openWhatsapp}
        className="flex size-11 shrink-0 items-center justify-center rounded-md text-muted hover:bg-hover sm:size-8"
      >
        <Icon name="whatsapp" className="size-5" />
      </a>
    </li>
  );
}

/** The follow-ups to make today. */
export function FollowUps({
  followUps,
  total,
  now,
}: {
  followUps: DueFollowUp[];
  total: number;
  now: number;
}) {
  const lead = useLeadRowActions();
  const viewAll = `${FOLLOW_UPS.viewAll}${total ? ` (${total})` : ""}`;
  return (
    <Card
      title={FOLLOW_UPS.title}
      hint={FOLLOW_UPS.hint}
      action={<CardLink href={leadsReceivedPath("FOLLOW_UP")} label={viewAll} />}
    >
      {!followUps.length && (
        <EmptyState icon="calendar-clock" title={FOLLOW_UPS.noneTitle} message={FOLLOW_UPS.none} />
      )}
      <ul>
        {followUps.map((row) => (
          <FollowUpRow key={row.id} lead={row} now={now} onOpen={() => lead.actions.view(row)} />
        ))}
      </ul>
      <LeadOverlays state={lead} now={now} />
    </Card>
  );
}

/** The latest enquiries, with the same row actions as the Leads page. */
export function RecentLeads({ leads, now }: { leads: Lead[]; now: number }) {
  const lead = useLeadRowActions();
  return (
    <section className="rounded-xl border border-line-soft bg-white">
      <header className="flex items-center justify-between gap-3 p-4 sm:px-6">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[15px] font-semibold text-ink">{RECENT.title}</h2>
          <p className="text-xs text-subtle">{RECENT.hint}</p>
        </div>
        <CardLink href={LEADS_PATH} label={RECENT.viewAll} />
      </header>
      {leads.length ? (
        <DataTable
          columns={leadColumns(lead.actions, now, 1)}
          rows={leads}
          rowId={(row) => row.id}
        />
      ) : (
        <EmptyState icon="nav-leads" title={RECENT.noneTitle} message={RECENT.none} />
      )}
      <LeadOverlays state={lead} now={now} />
    </section>
  );
}
