import type { Metadata } from "next";
import { BatchForm } from "@/features/batches/components/batch-form";
import { BATCH_FORM_MESSAGES } from "@/messages";

export const metadata: Metadata = { title: BATCH_FORM_MESSAGES.addTitle };

export default function NewBatchPage() {
  return <BatchForm batch={null} terms={null} />;
}
