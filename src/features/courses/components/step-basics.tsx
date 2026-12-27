"use client";

import { useRouter } from "next/navigation";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { ImageUpload, MultiSelect, Select, TextInput, Card } from "@/components";
import {
  COURSE_CATEGORIES,
  COURSE_CATEGORY_LABELS,
  COURSE_LANGUAGES,
  COURSE_LANGUAGE_LABELS,
  COURSE_MODES,
  COURSE_MODE_LABELS,
  STUDENT_TYPES,
  STUDENT_TYPE_LABELS,
} from "@/constants/enum";
import { COURSES_API, editCoursePath } from "@/constants/paths";
import { courseBasicsSchema } from "@/constants/schema-courses";
import { apiPatch, apiPost } from "@/lib/api-client";
import { toOptions } from "@/lib/utils";
import { COURSE_FORM_MESSAGES as TEXT } from "@/messages";
import type { CourseDetail } from "@/modules/courses/course-editor.service";
import { sendWithFile, useFileChange, useStepForm } from "../hooks/use-courses";
import { StepFooter, WizardShell } from "./wizard-shell";

type Values = {
  name: string;
  category: string;
  modes: string[];
  durationLabel: string;
  language: string;
  studentType: string;
  targetYears: number[];
};

const toValues = (course: CourseDetail | null): Values => ({
  name: course?.name ?? "",
  category: course?.category ?? "",
  modes: course?.modes.map(({ mode }) => mode) ?? [],
  durationLabel: course?.durationLabel ?? "",
  language: course?.language ?? "",
  studentType: course?.studentType ?? "",
  targetYears: course?.targetYears ?? [],
});

const CHOICES = [
  { name: "category", values: COURSE_CATEGORIES, labels: COURSE_CATEGORY_LABELS },
  { name: "language", values: COURSE_LANGUAGES, labels: COURSE_LANGUAGE_LABELS },
  { name: "studentType", values: STUDENT_TYPES, labels: STUDENT_TYPE_LABELS },
] as const;

/** The fields of step 1. */
function BasicsCard({
  form,
  years,
  course,
  thumbnail,
}: {
  form: UseFormReturn<Values>;
  years: number[];
  course: CourseDetail | null;
  thumbnail: ReturnType<typeof useFileChange>;
}) {
  const values = useWatch({ control: form.control });
  const { errors } = form.formState;
  const set = (name: keyof Values, value: Values[keyof Values]) =>
    form.setValue(name, value, { shouldDirty: true });
  const choiceSelect = (choice: (typeof CHOICES)[number]) => (
    <Select
      key={choice.name}
      label={TEXT[choice.name]}
      value={values[choice.name] ?? ""}
      options={toOptions<string>(
        choice.values,
        choice.labels as Record<string, string>,
        TEXT.notSet,
      )}
      error={errors[choice.name]?.message}
      onChange={(value) => set(choice.name, value)}
    />
  );
  return (
    <Card title={TEXT.steps[0]}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <TextInput
            compact
            required
            label={TEXT.name}
            error={errors.name?.message}
            {...form.register("name")}
          />
        </div>
        {choiceSelect(CHOICES[0])}
        <MultiSelect
          label={TEXT.mode}
          placeholder={TEXT.modePlaceholder}
          options={COURSE_MODES.map((mode) => ({ value: mode, label: COURSE_MODE_LABELS[mode] }))}
          values={values.modes ?? []}
          onChange={(picked) => set("modes", picked)}
        />
        {CHOICES.slice(1).map(choiceSelect)}
        <TextInput
          compact
          label={TEXT.duration}
          placeholder={TEXT.durationPlaceholder}
          error={errors.durationLabel?.message}
          {...form.register("durationLabel")}
        />
        <MultiSelect
          label={TEXT.targetYears}
          placeholder={TEXT.targetYearsPlaceholder}
          options={years.map((year) => ({ value: String(year), label: String(year) }))}
          values={(values.targetYears ?? []).map(String)}
          onChange={(picked) => set("targetYears", picked.map(Number))}
        />
        <div className="sm:col-span-2">
          <ImageUpload
            label={TEXT.thumbnail}
            hint={TEXT.thumbnailHint}
            labels={{
              drop: TEXT.drop,
              browse: TEXT.browse,
              remove: TEXT.removeImage,
              change: TEXT.changeImage,
            }}
            file={thumbnail.change ?? null}
            url={thumbnail.change === null ? null : (course?.thumbnail?.url ?? null)}
            error={thumbnail.error}
            onPick={thumbnail.pick}
            onRemove={() => thumbnail.pick(null)}
          />
        </div>
      </div>
    </Card>
  );
}

/** Step 1: what the course is. A new course is saved as a draft here. */
export function StepBasics({ course, years }: { course: CourseDetail | null; years: number[] }) {
  const router = useRouter();
  const thumbnail = useFileChange("thumbnail");
  const { form, submit, isSaving, errorMessage } = useStepForm<Values>({
    schema: courseBasicsSchema,
    defaultValues: toValues(course),
    save: (values) =>
      sendWithFile("thumbnail", thumbnail.change, (file) => {
        const body = { ...values, thumbnail: file };
        return course
          ? apiPatch(COURSES_API.course(course.id), body)
          : apiPost(COURSES_API.list, body);
      }),
  });
  const { isDirty } = form.formState;
  const unsaved = {
    isDirty: isDirty || thumbnail.change !== undefined,
    isSaving,
    save: (then: () => void) => void submit(then),
  };
  const next = () =>
    submit((result) => {
      const id = course?.id ?? (result.data as { id: string }).id;
      router.push(editCoursePath(id, 2));
    });
  return (
    <WizardShell step={1} course={course} unsaved={unsaved}>
      {(leave) => (
        <>
          <BasicsCard form={form} years={years} course={course} thumbnail={thumbnail} />
          <StepFooter
            step={1}
            courseId={course?.id ?? null}
            isSaving={isSaving}
            error={errorMessage}
            leave={leave}
            onContinue={next}
          />
        </>
      )}
    </WizardShell>
  );
}
