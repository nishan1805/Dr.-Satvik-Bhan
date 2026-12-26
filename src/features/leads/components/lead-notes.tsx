"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button, Icon, Textarea } from "@/components";
import { LEAD_LIMITS, NOTES_PREVIEW_COUNT } from "@/constants";
import { LEADS_API } from "@/constants/paths";
import { useLeadAction } from "@/features/leads/hooks/use-leads";
import { apiPost } from "@/lib/api-client";
import { formatDateTime } from "@/lib/date";
import { applyFieldErrors } from "@/lib/utils";
import { LEADS_MESSAGES } from "@/messages";
import { leadNoteSchema, type LeadNoteInput, type LeadDetail } from "@/constants/schema";
import { FormError } from "./lead-parts";

/** Writes one internal note. */
function LeadNoteForm({
  leadId,
  followUp,
  onDone,
}: {
  leadId: string;
  followUp?: string;
  onDone: () => void;
}) {
  const { run, errorMessage } = useLeadAction({ inForm: true });
  const form = useForm<LeadNoteInput>({
    resolver: zodResolver(leadNoteSchema),
    defaultValues: { body: "" },
  });
  const body = useWatch({ control: form.control, name: "body" });
  const { errors, isSubmitting } = form.formState;
  const submit = form.handleSubmit(async (values) => {
    const result = await run(() => apiPost(LEADS_API.notes(leadId), values));
    if (result.ok) onDone();
    else applyFieldErrors(form.setError, result.error.fields);
  });
  return (
    <form
      method="post"
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-3 rounded-b-lg border border-brand-500 p-4"
    >
      <FormError message={errorMessage} />
      <p className="text-[11px] text-subtle">{LEADS_MESSAGES.noteVisibility}</p>
      <Textarea
        autoFocus
        label={LEADS_MESSAGES.noteTitle}
        placeholder={LEADS_MESSAGES.notePlaceholder}
        maxLength={LEAD_LIMITS.note.max}
        length={body.length}
        error={errors.body?.message}
        {...form.register("body")}
      />
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {followUp && (
          <span className="mr-auto flex items-center gap-1.5 rounded-md bg-brand-50 px-2.5 py-1.5 text-[11px] font-medium text-follow">
            <Icon name="calendar" className="size-4" />
            {followUp}
          </span>
        )}
        <Button variant="secondary" size="medium" onClick={onDone}>
          {LEADS_MESSAGES.cancel}
        </Button>
        <Button type="submit" size="medium" disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? LEADS_MESSAGES.saving : LEADS_MESSAGES.saveNote}
        </Button>
      </div>
    </form>
  );
}

/** "Activity & notes": the latest few, all on request, and a form for a new one. */
export function LeadNotes({ lead, now }: { lead: LeadDetail; now: number }) {
  const [isAll, setIsAll] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const shown = isAll ? lead.notes : lead.notes.slice(-NOTES_PREVIEW_COUNT);
  return (
    <section className="rounded-lg border border-line-soft">
      <div className="flex min-h-11 items-center justify-between rounded-t-lg border-b border-line-soft bg-panel px-4">
        <h3 className="text-base font-semibold text-text">{LEADS_MESSAGES.notes}</h3>
        {lead.notes.length > NOTES_PREVIEW_COUNT && (
          <button
            type="button"
            onClick={() => setIsAll((value) => !value)}
            className="min-h-11 text-xs font-medium text-brand-500"
          >
            {isAll ? LEADS_MESSAGES.showLess : LEADS_MESSAGES.viewAll}
          </button>
        )}
      </div>
      <ul>
        {shown.map((note) => (
          <li
            key={note.id}
            className="flex justify-between gap-3 border-b border-line-soft px-4 py-3"
          >
            <div className="min-w-0">
              <p className="whitespace-pre-wrap break-words text-sm font-medium text-text">
                {note.body}
              </p>
              <p className="text-xs text-subtle">
                {note.authorName ?? LEADS_MESSAGES.unknownAuthor}
              </p>
            </div>
            <time dateTime={note.createdAt} className="shrink-0 text-xs text-subtle">
              {formatDateTime(note.createdAt, now)}
            </time>
          </li>
        ))}
        {!shown.length && (
          <li className="px-4 py-3 text-sm text-subtle">{LEADS_MESSAGES.noNotes}</li>
        )}
      </ul>
      {isAdding ? (
        <LeadNoteForm
          leadId={lead.id}
          followUp={
            lead.followUp
              ? LEADS_MESSAGES.followUpChip(formatDateTime(lead.followUp.at, now))
              : undefined
          }
          onDone={() => setIsAdding(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="min-h-12 w-full rounded-b-lg bg-panel text-sm font-semibold text-muted hover:bg-hover"
        >
          {LEADS_MESSAGES.addNote}
        </button>
      )}
    </section>
  );
}
