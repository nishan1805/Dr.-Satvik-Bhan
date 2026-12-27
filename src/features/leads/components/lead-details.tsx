"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { FormError, Button, TextInput } from "@/components";
import { LEADS_API } from "@/constants/paths";
import { formatPhone, localDigits } from "@/constants/regex";
import { useLeadAction } from "@/features/leads/hooks/use-leads";
import { apiPatch } from "@/lib/api-client";
import { applyFieldErrors } from "@/lib/utils";
import { LEADS_MESSAGES } from "@/messages";
import { leadDetailsSchema, type LeadDetail, type LeadDetailsInput } from "@/constants/schema";
import { CourseSelect, type ChosenCourse } from "@/features/courses/components/course-select";
import { CopyButton } from "./lead-parts";

type FormValues = {
  fullName: string;
  phone: string;
  email: string;
  courseId: string | null;
  targetYear: string;
};

// The schema turns the typed text into the request body, so the two types differ.
const resolver = zodResolver(leadDetailsSchema) as unknown as Resolver<
  FormValues,
  unknown,
  LeadDetailsInput
>;

const toValues = (lead: LeadDetail): FormValues => ({
  fullName: lead.fullName,
  phone: localDigits(lead.phone),
  email: lead.email ?? "",
  courseId: lead.courseId,
  targetYear: lead.targetYear?.toString() ?? "",
});

const toCourse = (lead: LeadDetail): ChosenCourse | null =>
  lead.courseId ? { id: lead.courseId, name: lead.courseName ?? "" } : null;

function useLeadEditForm(lead: LeadDetail) {
  const { run, errorMessage } = useLeadAction({ inForm: true });
  const [course, setCourse] = useState(() => toCourse(lead));
  const form = useForm<FormValues, unknown, LeadDetailsInput>({
    resolver,
    defaultValues: toValues(lead),
    // Follows the saved lead, without overwriting what is being typed.
    values: toValues(lead),
    resetOptions: { keepDirtyValues: true },
  });
  const submit = form.handleSubmit(async (values) => {
    const result = await run(() => apiPatch(LEADS_API.lead(lead.id), values));
    if (result.ok) form.reset(form.getValues());
    else applyFieldErrors(form.setError, result.error.fields);
  });
  const chooseCourse = (next: ChosenCourse | null) => {
    setCourse(next);
    form.setValue("courseId", next?.id ?? null, { shouldDirty: true });
  };
  const reset = () => {
    form.reset(toValues(lead));
    setCourse(toCourse(lead));
  };
  return { form, submit, errorMessage, course, chooseCourse, reset };
}

/** The lead's basic details, edited in place. */
export function LeadDetails({ lead }: { lead: LeadDetail }) {
  const { form, submit, errorMessage, course, chooseCourse, reset } = useLeadEditForm(lead);
  const { errors, isSubmitting, isDirty } = form.formState;
  const phone = formatPhone(lead.phone);
  return (
    <form
      method="post"
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-3 rounded-lg border border-line-soft p-4"
    >
      <h3 className="text-base font-semibold text-text">{LEADS_MESSAGES.basics}</h3>
      <FormError message={errorMessage} />
      <TextInput
        compact
        required
        label={LEADS_MESSAGES.fullName}
        error={errors.fullName?.message}
        {...form.register("fullName")}
      />
      <TextInput
        compact
        required
        type="tel"
        inputMode="numeric"
        label={LEADS_MESSAGES.mobile}
        error={errors.phone?.message}
        trailing={
          <CopyButton
            text={phone}
            label={LEADS_MESSAGES.copyPhone}
            done={LEADS_MESSAGES.phoneCopied(phone)}
          />
        }
        {...form.register("phone")}
      />
      <TextInput
        compact
        type="email"
        label={LEADS_MESSAGES.email}
        error={errors.email?.message}
        trailing={
          lead.email && (
            <CopyButton
              text={lead.email}
              label={LEADS_MESSAGES.copyEmail}
              done={LEADS_MESSAGES.emailCopied(lead.email)}
            />
          )
        }
        {...form.register("email")}
      />
      <CourseSelect
        count={(course) => course.leadCount}
        variant="field"
        label={LEADS_MESSAGES.courseInterest}
        emptyLabel={LEADS_MESSAGES.noCourse}
        selected={course}
        error={errors.courseId?.message}
        onSelect={chooseCourse}
      />
      <TextInput
        compact
        inputMode="numeric"
        label={LEADS_MESSAGES.targetYear}
        error={errors.targetYear?.message}
        {...form.register("targetYear")}
      />
      <div className="flex justify-end gap-2.5">
        {isDirty && (
          <Button variant="secondary" size="medium" onClick={reset}>
            {LEADS_MESSAGES.reset}
          </Button>
        )}
        <Button
          type="submit"
          size="medium"
          disabled={!isDirty || isSubmitting}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? LEADS_MESSAGES.saving : LEADS_MESSAGES.save}
        </Button>
      </div>
    </form>
  );
}
