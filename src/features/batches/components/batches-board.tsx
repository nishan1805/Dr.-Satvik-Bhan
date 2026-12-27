"use client";

import Link from "next/link";
import { useState } from "react";
import { buttonClasses, ConfirmDialog, DataTable, EmptyState, Pagination } from "@/components";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { BATCHES_API, BATCHES_PATH } from "@/constants/paths";
import type { BatchListQuery } from "@/constants/schema-batches";
import { apiDelete, apiPatch, apiPost } from "@/lib/api-client";
import { BATCHES_MESSAGES as TEXT } from "@/messages";
import type { Batch, BatchPage } from "@/modules/batches/batches.service";
import { batchesHref } from "../batches-url";
import { useBatchAction, useBatchesFilters } from "../hooks/use-batches";
import { batchColumns, type BatchActions } from "./batches-table";

function NoBatches({ query }: { query: BatchListQuery }) {
  // Page size is not a filter, so it does not count.
  const isFiltered = batchesHref(query, { pageSize: DEFAULT_PAGE_SIZE }) !== BATCHES_PATH;
  if (!isFiltered) {
    return <EmptyState icon="nav-batches" title={TEXT.noneTitle} message={TEXT.noneYet} />;
  }
  const reset = (
    <Link href={BATCHES_PATH} className={buttonClasses("secondary", "medium")}>
      {TEXT.resetFilters}
    </Link>
  );
  return <EmptyState icon="search" title={TEXT.emptyTitle} message={TEXT.empty} action={reset} />;
}

function DeleteBatchDialog({ batch, onClose }: { batch: Batch; onClose: () => void }) {
  const action = useBatchAction({ inForm: true });
  const remove = async () => {
    const result = await action.run(() => apiDelete(BATCHES_API.batch(batch.id), {}));
    if (result.ok) onClose();
  };
  return (
    <ConfirmDialog
      tone="danger"
      title={TEXT.deleteTitle}
      description={TEXT.deleteBody(batch.name, batch.courseName)}
      error={action.errorMessage}
      labels={{ confirm: TEXT.confirmDelete, pending: TEXT.deleting, cancel: TEXT.cancel }}
      isPending={action.isPending}
      onConfirm={remove}
      onClose={onClose}
    />
  );
}

/** The table with its pagination and delete dialog. `data` comes from the server. */
export function BatchesBoard({ data, query }: { data: BatchPage; query: BatchListQuery }) {
  const action = useBatchAction();
  const { setFilters } = useBatchesFilters(query);
  const [deleting, setDeleting] = useState<Batch | null>(null);
  const actions: BatchActions = {
    setStatus: (batch, status) =>
      void action.run(() => apiPatch(BATCHES_API.status(batch.id), { status })),
    duplicate: (batch) => void action.run(() => apiPost(BATCHES_API.duplicate(batch.id))),
    remove: setDeleting,
  };
  return (
    <>
      {data.total ? (
        <>
          <DataTable
            columns={batchColumns(actions, (data.page - 1) * data.pageSize + 1)}
            rows={data.batches}
            rowId={(batch) => batch.id}
          />
          <Pagination {...data} noun={TEXT.noun} onChange={setFilters} />
        </>
      ) : (
        <NoBatches query={query} />
      )}
      {deleting && <DeleteBatchDialog batch={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}
