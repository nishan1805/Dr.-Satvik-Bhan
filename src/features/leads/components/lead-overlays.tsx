"use client";

import { useState } from "react";
import type { LeadStatus } from "@/constants/enum";
import { LEADS_API } from "@/constants/paths";
import type { Lead } from "@/constants/schema";
import { apiPatch } from "@/lib/api-client";
import { useLeadAction } from "../hooks/use-leads";
import { DeleteLeadsDialog, FollowUpDialog } from "./lead-dialogs";
import { LeadDrawer } from "./lead-drawer";
import type { LeadActions } from "./leads-table";

/** What can be done with leads from any list, and which drawer or dialog is open. */
export function useLeadRowActions() {
  const { run, isPending: isChanging } = useLeadAction();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState<Lead | null>(null);
  const [deleting, setDeleting] = useState<Lead[] | null>(null);
  const changeStatus = (ids: string[], status: LeadStatus) =>
    run(() => apiPatch(LEADS_API.bulk, { ids, status }));
  const actions: LeadActions = {
    view: (lead) => setDetailId(lead.id),
    changeStatus: (lead, status) => void changeStatus([lead.id], status),
    schedule: setScheduling,
    remove: (lead) => setDeleting([lead]),
  };
  const open = { detailId, setDetailId, scheduling, setScheduling, deleting, setDeleting };
  return { actions, changeStatus, isChanging, ...open };
}

/**
 * The drawer and dialogs of those actions. Render it outside the list, so they stay open
 * when a change empties a filtered list.
 */
export function LeadOverlays({
  state,
  now,
  onDeleted,
}: {
  state: ReturnType<typeof useLeadRowActions>;
  now: number;
  onDeleted?: () => void;
}) {
  const { detailId, scheduling, deleting } = state;
  return (
    <>
      {detailId && (
        <LeadDrawer
          id={detailId}
          now={now}
          isChanging={state.isChanging}
          onStatus={(lead, status) => void state.changeStatus([lead.id], status)}
          onSchedule={state.setScheduling}
          onClose={() => state.setDetailId(null)}
        />
      )}
      {scheduling && <FollowUpDialog lead={scheduling} onClose={() => state.setScheduling(null)} />}
      {deleting && (
        <DeleteLeadsDialog
          leads={deleting}
          onClose={() => state.setDeleting(null)}
          onDeleted={() => {
            state.setDeleting(null);
            onDeleted?.();
          }}
        />
      )}
    </>
  );
}
