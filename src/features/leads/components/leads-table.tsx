"use client";

import { DropdownMenu, Icon, MENU_ITEM_CLASS, type Column } from "@/components";
import type { LeadStatus } from "@/constants/enum";
import { formatPhone, whatsappHref } from "@/constants/regex";
import { formatDateTime } from "@/lib/date";
import { initials } from "@/lib/utils";
import { LEADS_MESSAGES } from "@/messages";
import type { Lead } from "@/constants/schema";
import { useCopy, StatusMenuItems, CopyButton, LeadStatusBadge } from "./lead-parts";

export type LeadActions = {
  view: (lead: Lead) => void;
  changeStatus: (lead: Lead, status: LeadStatus) => void;
  schedule: (lead: Lead) => void;
  remove: (lead: Lead) => void;
};

function MenuButton({
  icon,
  label,
  className = "",
  onClick,
}: {
  icon: string;
  label: string;
  className?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      className={`${MENU_ITEM_CLASS} ${className}`}
      onClick={onClick}
    >
      <Icon name={icon} className="size-4" />
      {label}
    </button>
  );
}

function MenuItems({
  lead,
  actions,
  close,
}: {
  lead: Lead;
  actions: LeadActions;
  close: () => void;
}) {
  const copy = useCopy();
  const phone = formatPhone(lead.phone);
  const pick = (action: () => void) => () => {
    close();
    action();
  };
  return (
    <>
      <MenuButton
        icon="view"
        label={LEADS_MESSAGES.view}
        onClick={pick(() => actions.view(lead))}
      />
      <a
        role="menuitem"
        href={whatsappHref(lead.phone)}
        target="_blank"
        rel="noreferrer"
        className={MENU_ITEM_CLASS}
        onClick={close}
      >
        <Icon name="whatsapp" className="size-5" />
        {LEADS_MESSAGES.openWhatsapp}
      </a>
      <MenuButton
        icon="copy"
        label={LEADS_MESSAGES.copyPhone}
        onClick={pick(() => copy(phone, LEADS_MESSAGES.phoneCopied(phone)))}
      />
      <StatusMenuItems
        current={lead.status}
        onPick={(status) =>
          pick(() => status !== lead.status && actions.changeStatus(lead, status))()
        }
      />
      <hr className="my-1 border-line-soft" />
      <MenuButton
        icon="calendar"
        label={LEADS_MESSAGES.schedule}
        onClick={pick(() => actions.schedule(lead))}
      />
      <MenuButton
        icon="trash"
        label={LEADS_MESSAGES.deleteLead}
        className="text-danger"
        onClick={pick(() => actions.remove(lead))}
      />
    </>
  );
}

/** The "•••" menu of a row. */
function LeadRowMenu({ lead, actions }: { lead: Lead; actions: LeadActions }) {
  return (
    <DropdownMenu
      label={LEADS_MESSAGES.actionsFor(lead.fullName)}
      trigger={
        <span className="flex size-11 items-center justify-center text-subtle sm:size-8">
          <Icon name="more" />
        </span>
      }
    >
      {(close) => <MenuItems lead={lead} actions={actions} close={close} />}
    </DropdownMenu>
  );
}

const { columns: HEAD } = LEADS_MESSAGES;

function NameCell({ lead, onOpen }: { lead: Lead; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="flex min-h-11 items-center gap-3 text-left">
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-soft text-xs font-semibold text-muted"
      >
        {initials(lead.fullName)}
      </span>
      <span className="whitespace-nowrap font-semibold text-ink">{lead.fullName}</span>
    </button>
  );
}

function PhoneCell({ phone }: { phone: string }) {
  const shown = formatPhone(phone);
  return (
    <span className="flex items-center gap-1 whitespace-nowrap">
      {shown}
      <CopyButton
        text={shown}
        label={LEADS_MESSAGES.copyPhone}
        done={LEADS_MESSAGES.phoneCopied(shown)}
      />
    </span>
  );
}

function ActionsCell({ lead, actions }: { lead: Lead; actions: LeadActions }) {
  return (
    <span className="flex items-center justify-end gap-1">
      <a
        href={whatsappHref(lead.phone)}
        target="_blank"
        rel="noreferrer"
        aria-label={LEADS_MESSAGES.openWhatsapp}
        className="flex size-11 items-center justify-center rounded-md text-muted hover:bg-hover sm:size-8"
      >
        <Icon name="whatsapp" className="size-5" />
      </a>
      <LeadRowMenu lead={lead} actions={actions} />
    </span>
  );
}

/** What each column of the leads table shows. */
export function leadColumns(
  actions: LeadActions,
  now: number,
  firstNumber: number,
): Column<Lead>[] {
  return [
    { key: "serial", header: HEAD.serial, cell: (_lead, index) => firstNumber + index },
    {
      key: "name",
      header: HEAD.name,
      cell: (lead) => <NameCell lead={lead} onOpen={() => actions.view(lead)} />,
    },
    { key: "phone", header: HEAD.phone, cell: (lead) => <PhoneCell phone={lead.phone} /> },
    { key: "course", header: HEAD.course, cell: (lead) => lead.courseName ?? "—" },
    {
      key: "received",
      header: HEAD.received,
      cell: (lead) => (
        <span className="whitespace-nowrap">{formatDateTime(lead.receivedAt, now)}</span>
      ),
    },
    {
      key: "status",
      header: HEAD.status,
      cell: (lead) => <LeadStatusBadge status={lead.status} />,
    },
    {
      key: "actions",
      header: HEAD.actions,
      isHeaderHidden: true,
      cell: (lead) => <ActionsCell lead={lead} actions={actions} />,
    },
  ];
}
