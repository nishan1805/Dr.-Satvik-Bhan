"use client";

import Link from "next/link";
import { useState } from "react";
import {
  BULK_ACTION_CLASS,
  BulkActionBar,
  DropdownMenu,
  Icon,
  buttonClasses,
  DataTable,
  EmptyState,
  Pagination,
} from "@/components";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import type { LeadStatus } from "@/constants/enum";
import { API_V1_PATH, LEADS_API, LEADS_PATH } from "@/constants/paths";
import { useLeadAction, useLeadsFilters } from "@/features/leads/hooks/use-leads";
import { apiPatch } from "@/lib/api-client";
import { LEADS_MESSAGES } from "@/messages";
import type { LeadPage } from "@/modules/leads/leads.service";
import type { Lead, LeadListQuery } from "@/constants/schema";
import { leadsHref } from "../leads-url";
import { DeleteLeadsDialog, FollowUpDialog } from "./lead-dialogs";
import { LeadDrawer } from "./lead-drawer";
import { StatusMenuItems } from "./lead-parts";
import { leadColumns, type LeadActions } from "./leads-table";

/** Actions on the ticked leads. */
function LeadsBulkBar({
  ids,
  isChanging,
  onStatus,
  onDelete,
  onClear,
}: {
  ids: string[];
  isChanging: boolean;
  onStatus: (status: LeadStatus) => void;
  onDelete: () => void;
  onClear: () => void;
}) {
  const exportHref = `${API_V1_PATH}${LEADS_API.export}?${new URLSearchParams({ ids: ids.join(",") })}`;
  return (
    <BulkActionBar
      countLabel={LEADS_MESSAGES.selected(ids.length)}
      clearLabel={LEADS_MESSAGES.clear}
      onClear={onClear}
    >
      {isChanging ? (
        <button type="button" disabled aria-busy className={BULK_ACTION_CLASS}>
          {LEADS_MESSAGES.saving}
        </button>
      ) : (
        <DropdownMenu
          label={LEADS_MESSAGES.changeStatus}
          trigger={
            <span className={BULK_ACTION_CLASS}>
              {LEADS_MESSAGES.changeStatus}
              <Icon name="chevron-down" className="size-3" />
            </span>
          }
        >
          {(close) => (
            <StatusMenuItems
              onPick={(status) => {
                close();
                onStatus(status);
              }}
            />
          )}
        </DropdownMenu>
      )}
      <a href={exportHref} download className={BULK_ACTION_CLASS}>
        <Icon name="download" className="size-3.5" />
        {LEADS_MESSAGES.exportCsv}
      </a>
      <button type="button" onClick={onDelete} className={`${BULK_ACTION_CLASS} !bg-danger/30`}>
        <Icon name="trash" className="size-4" />
        {LEADS_MESSAGES.delete}
      </button>
    </BulkActionBar>
  );
}

function NoLeads({ query }: { query: LeadListQuery }) {
  // Page size is not a filter, so it does not count.
  const isFiltered = leadsHref(query, { pageSize: DEFAULT_PAGE_SIZE }) !== LEADS_PATH;
  if (!isFiltered) return <EmptyState message={LEADS_MESSAGES.noneRecent} />;
  const reset = (
    <Link href={LEADS_PATH} className={buttonClasses("secondary", "medium")}>
      {LEADS_MESSAGES.resetFilters}
    </Link>
  );
  return <EmptyState message={LEADS_MESSAGES.empty} action={reset} />;
}

/** The table with its pagination, bulk bar, drawer and dialogs. `data` comes from the server. */
export function LeadsBoard({
  data,
  query,
  now,
}: {
  data: LeadPage;
  query: LeadListQuery;
  now: number;
}) {
  const { run, isPending: isChanging } = useLeadAction();
  const { setFilters } = useLeadsFilters(query);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [detailId, setDetailId] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState<Lead | null>(null);
  const [deleting, setDeleting] = useState<Lead[] | null>(null);
  const chosen = data.leads.filter((lead) => selected.has(lead.id));
  const ids = chosen.map((lead) => lead.id);
  const clear = () => setSelected(new Set());
  const changeStatus = (leadIds: string[], status: LeadStatus) =>
    run(() => apiPatch(LEADS_API.bulk, { ids: leadIds, status }));
  const actions: LeadActions = {
    view: (lead) => setDetailId(lead.id),
    changeStatus: (lead, status) => void changeStatus([lead.id], status),
    schedule: setScheduling,
    remove: (lead) => setDeleting([lead]),
  };
  return (
    <>
      {data.total ? (
        <>
          <DataTable
            columns={leadColumns(actions, now, (data.page - 1) * data.pageSize + 1)}
            rows={data.leads}
            rowId={(lead) => lead.id}
            selected={selected}
            onSelect={setSelected}
            labels={{
              selectAll: LEADS_MESSAGES.selectAll,
              select: (lead) => LEADS_MESSAGES.select(lead.fullName),
            }}
          />
          <Pagination {...data} noun={LEADS_MESSAGES.noun} onChange={setFilters} />
        </>
      ) : (
        <NoLeads query={query} />
      )}
      {ids.length > 0 && (
        <LeadsBulkBar
          ids={ids}
          isChanging={isChanging}
          onStatus={(status) => void changeStatus(ids, status)}
          onDelete={() => setDeleting(chosen)}
          onClear={clear}
        />
      )}
      {/* Outside the list, so they stay open when a change empties a filtered list. */}
      {detailId && (
        <LeadDrawer
          id={detailId}
          now={now}
          isChanging={isChanging}
          onStatus={(lead, status) => void changeStatus([lead.id], status)}
          onSchedule={setScheduling}
          onClose={() => setDetailId(null)}
        />
      )}
      {scheduling && <FollowUpDialog lead={scheduling} onClose={() => setScheduling(null)} />}
      {deleting && (
        <DeleteLeadsDialog
          leads={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null);
            clear();
          }}
        />
      )}
    </>
  );
}
