import { StatusTabs } from "@/components";
import { BATCH_STATUSES, BATCH_STATUS_LABELS } from "@/constants/enum";
import type { BatchListQuery } from "@/constants/schema-batches";
import { BATCHES_MESSAGES as TEXT } from "@/messages";
import type { BatchCounts, BatchPage } from "@/modules/batches/batches.service";
import { batchesHref } from "../batches-url";
import { BatchesBoard } from "./batches-board";

// Server components; the ones that wait let the page show a skeleton meanwhile.

/** All and one per status. Without `counts` they show while the numbers load. */
export function BatchesTabs({ query, counts }: { query: BatchListQuery; counts?: BatchCounts }) {
  const tabs = [undefined, ...BATCH_STATUSES].map((status) => ({
    label: status ? BATCH_STATUS_LABELS[status] : TEXT.all,
    count: counts?.[status ?? "ALL"],
    href: batchesHref(query, { status }),
    isActive: query.status === status,
  }));
  return <StatusTabs label={TEXT.tabs} tabs={tabs} />;
}

export async function CountedBatchesTabs({
  query,
  data,
}: {
  query: BatchListQuery;
  data: Promise<BatchPage>;
}) {
  return <BatchesTabs query={query} counts={(await data).counts} />;
}

export async function BatchesList({
  query,
  data,
}: {
  query: BatchListQuery;
  data: Promise<BatchPage>;
}) {
  return <BatchesBoard data={await data} query={query} />;
}
