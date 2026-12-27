import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { BatchForm } from "@/features/batches/components/batch-form";
import { AppError } from "@/lib/errors";
import { BATCH_FORM_MESSAGES } from "@/messages";
import { getBatch, type Batch } from "@/modules/batches/batches.service";
import { getCourseTerms } from "@/modules/courses/courses.service";

export const metadata: Metadata = { title: BATCH_FORM_MESSAGES.editTitle };

async function findOr404(id: string): Promise<Batch> {
  if (!z.uuid().safeParse(id).success) notFound();
  try {
    return await getBatch(id);
  } catch (error) {
    if (error instanceof AppError) notFound();
    throw error;
  }
}

export default async function EditBatchPage({ params }: { params: Promise<{ id: string }> }) {
  const batch = await findOr404((await params).id);
  const terms = batch.courseId ? await getCourseTerms(batch.courseId) : null;
  return <BatchForm batch={batch} terms={terms} />;
}
