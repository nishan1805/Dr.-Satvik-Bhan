"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Breadcrumb, Button, ConfirmDialog, FormError, PageHeader } from "@/components";
import { BATCHES_PATH } from "@/constants/paths";
import { BATCHES_MESSAGES, BATCH_FORM_MESSAGES as TEXT } from "@/messages";
import type { Batch } from "@/modules/batches/batches.service";
import type { CourseTerms } from "@/modules/courses/courses.service";
import { useBatchForm, type BatchFormState } from "../hooks/use-batches";
import { FeeSection, ModeSection } from "./batch-price-sections";
import { CourseSection, DatesSection, StatusSection } from "./batch-sections";

/** Going back to the list; typed changes are confirmed first. */
function useLeave({ form }: BatchFormState) {
  const router = useRouter();
  const [isAsking, setIsAsking] = useState(false);
  const { isDirty } = form.formState;
  const go = () => router.push(BATCHES_PATH);
  const leave = () => (isDirty ? setIsAsking(true) : go());
  return { leave, go, isAsking, stay: () => setIsAsking(false) };
}

function DiscardDialog({ onDiscard, onClose }: { onDiscard: () => void; onClose: () => void }) {
  return (
    <ConfirmDialog
      title={TEXT.discardTitle}
      description={TEXT.discardBody}
      labels={{ confirm: TEXT.discard, pending: TEXT.discarding, cancel: TEXT.keepEditing }}
      isPending={false}
      onConfirm={onDiscard}
      onClose={onClose}
    />
  );
}

/** Add a batch, or edit the given one. */
export function BatchForm({ batch, terms }: { batch: Batch | null; terms: CourseTerms | null }) {
  const state = useBatchForm(batch, terms);
  const { leave, go, isAsking, stay } = useLeave(state);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void state.submit(go);
  };
  const idle = batch ? TEXT.save : TEXT.create;
  return (
    <main className="flex flex-col gap-4 p-4 pb-24 sm:p-8 sm:pb-24">
      <Breadcrumb
        label={TEXT.breadcrumb}
        parent={BATCHES_MESSAGES.title}
        current={batch?.name ?? TEXT.addCrumb}
        onParent={leave}
      />
      <PageHeader
        title={batch ? TEXT.editTitle : TEXT.addTitle}
        intro={batch ? TEXT.editIntro : TEXT.addIntro}
      />
      <form method="post" noValidate onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <CourseSection state={state} />
            <DatesSection state={state} />
            <ModeSection state={state} />
            <FeeSection state={state} />
          </div>
          <div className="lg:w-80 lg:shrink-0">
            <StatusSection state={state} />
          </div>
        </div>
        <FormError message={state.errorMessage} />
        <div className="flex justify-between gap-3">
          <Button variant="secondary" size="medium" onClick={leave}>
            {TEXT.cancel}
          </Button>
          <Button type="submit" size="medium" disabled={state.isSaving} aria-busy={state.isSaving}>
            {state.isSaving ? TEXT.saving : idle}
          </Button>
        </div>
      </form>
      {isAsking && <DiscardDialog onDiscard={go} onClose={stay} />}
    </main>
  );
}
