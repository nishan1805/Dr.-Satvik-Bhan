"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch, type Control } from "react-hook-form";
import {
  Button,
  DatePicker,
  Modal,
  ModalFooter,
  Select,
  Textarea,
  TimePicker,
  ConfirmDialog,
} from "@/components";
import { LEAD_LIMITS } from "@/constants";
import { FOLLOW_UP_CHANNELS, FOLLOW_UP_CHANNEL_LABELS } from "@/constants/enum";
import { LEADS_API } from "@/constants/paths";
import { formatPhone } from "@/constants/regex";
import { useLeadAction } from "@/features/leads/hooks/use-leads";
import { apiPut, apiDelete } from "@/lib/api-client";
import { addDays, toLocalDate } from "@/lib/date";
import { applyFieldErrors } from "@/lib/utils";
import { LEADS_MESSAGES } from "@/messages";
import { followUpSchema, type FollowUpInput, type Lead } from "@/constants/schema";
import { FormError } from "./lead-parts";

const CHANNELS = FOLLOW_UP_CHANNELS.map((value) => ({
  value,
  label: FOLLOW_UP_CHANNEL_LABELS[value],
}));

function useFollowUpForm(leadId: string, onSaved: () => void) {
  const { run, errorMessage } = useLeadAction({ inForm: true });
  const form = useForm<FollowUpInput>({
    resolver: zodResolver(followUpSchema),
    // Tomorrow, so the default is never already past.
    defaultValues: {
      date: addDays(toLocalDate(new Date()), 1),
      time: "18:00",
      channel: "WHATSAPP",
      note: "",
    },
  });
  const submit = form.handleSubmit(async (values) => {
    const result = await run(() => apiPut(LEADS_API.followUp(leadId), values));
    if (result.ok) onSaved();
    else applyFieldErrors(form.setError, result.error.fields);
  });
  return { form, submit, errorMessage };
}

/** When and how: the three pickers of the form. */
function WhenFields({ control }: { control: Control<FollowUpInput> }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={control}
          name="date"
          render={({ field, fieldState }) => (
            <DatePicker
              required
              label={LEADS_MESSAGES.date}
              value={field.value}
              min={toLocalDate(new Date())}
              onChange={(day) => field.onChange(day ?? "")}
              error={fieldState.error?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="time"
          render={({ field, fieldState }) => (
            <TimePicker
              required
              label={LEADS_MESSAGES.time}
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
            />
          )}
        />
      </div>
      <Controller
        control={control}
        name="channel"
        render={({ field }) => (
          <Select
            label={LEADS_MESSAGES.channel}
            options={CHANNELS}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
    </>
  );
}

/** Sets when and how to contact a lead again. */
export function FollowUpDialog({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  const { form, submit, errorMessage } = useFollowUpForm(lead.id, onClose);
  const { errors, isSubmitting } = form.formState;
  const note = useWatch({ control: form.control, name: "note" });
  return (
    <Modal
      title={LEADS_MESSAGES.schedule}
      description={LEADS_MESSAGES.scheduleFor(lead.fullName, formatPhone(lead.phone))}
      onClose={onClose}
    >
      <form method="post" noValidate onSubmit={submit}>
        <div className="flex flex-col gap-4 px-6 py-5">
          <FormError message={errorMessage} />
          <WhenFields control={form.control} />
          <Textarea
            label={LEADS_MESSAGES.reminderNote}
            maxLength={LEAD_LIMITS.followUpNote.max}
            length={note.length}
            error={errors.note?.message}
            {...form.register("note")}
          />
        </div>
        <ModalFooter>
          <Button variant="secondary" size="medium" onClick={onClose}>
            {LEADS_MESSAGES.cancel}
          </Button>
          <Button type="submit" size="medium" disabled={isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting ? LEADS_MESSAGES.scheduling : LEADS_MESSAGES.schedule}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}

/** Says exactly what will be lost before deleting. */
export function DeleteLeadsDialog({
  leads,
  onDeleted,
  onClose,
}: {
  leads: Lead[];
  onDeleted: () => void;
  onClose: () => void;
}) {
  const { run, isPending, errorMessage } = useLeadAction({ inForm: true });
  const [first] = leads;
  const remove = async () => {
    const ids = leads.map((lead) => lead.id);
    const result = await run(() => apiDelete(LEADS_API.bulk, { ids }));
    if (result.ok) onDeleted();
  };
  return (
    <ConfirmDialog
      title={LEADS_MESSAGES.deleteTitle(leads.length)}
      description={
        leads.length === 1 && first
          ? LEADS_MESSAGES.deleteOne(first.fullName, first.noteCount)
          : LEADS_MESSAGES.deleteMany(leads.length)
      }
      tone="danger"
      labels={{
        confirm: LEADS_MESSAGES.deleteConfirm(leads.length),
        pending: LEADS_MESSAGES.deleting,
        cancel: LEADS_MESSAGES.cancel,
      }}
      isPending={isPending}
      error={errorMessage}
      onConfirm={remove}
      onClose={onClose}
    >
      <div className="mt-2 rounded-lg border border-danger/30 bg-danger-soft p-3.5 text-xs">
        <p className="font-semibold text-danger">{LEADS_MESSAGES.cannotUndo}</p>
        <ul className="mt-1.5 list-disc pl-4 text-text">
          {LEADS_MESSAGES.deleteWarnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      </div>
    </ConfirmDialog>
  );
}
