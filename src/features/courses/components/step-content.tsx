"use client";

import { useRouter } from "next/navigation";
import { useWatch } from "react-hook-form";
import { Textarea } from "@/components";
import { COURSE_LIMITS } from "@/constants";
import { COURSES_API, editCoursePath } from "@/constants/paths";
import { courseDescriptionsSchema } from "@/constants/schema-courses";
import { apiPatch } from "@/lib/api-client";
import { COURSE_FORM_MESSAGES as TEXT } from "@/messages";
import type { CourseDetail } from "@/modules/courses/course-editor.service";
import { featureItems, moduleItems } from "../course-items";
import { useStepForm } from "../hooks/use-courses";
import { ItemSection } from "./item-section";
import { Card, StepFooter, WizardShell } from "./wizard-shell";

type Values = { shortDescription: string; longDescription: string };

const FIELDS = [
  { name: "shortDescription", max: COURSE_LIMITS.shortDescription },
  { name: "longDescription", max: COURSE_LIMITS.longDescription },
] as const;

/** Step 3: descriptions, syllabus and what is included. */
export function StepContent({ course }: { course: CourseDetail }) {
  const router = useRouter();
  const { form, submit, isSaving, errorMessage } = useStepForm<Values>({
    schema: courseDescriptionsSchema,
    defaultValues: {
      shortDescription: course.shortDescription ?? "",
      longDescription: course.longDescription ?? "",
    },
    save: (values) => apiPatch(COURSES_API.course(course.id), values),
  });
  const values = useWatch({ control: form.control });
  const { errors, isDirty } = form.formState;
  const unsaved = { isDirty, isSaving, save: (then: () => void) => void submit(then) };
  return (
    <WizardShell step={3} course={course} unsaved={unsaved}>
      {(leave) => (
        <>
          <Card title={TEXT.descriptions}>
            {FIELDS.map(({ name, max }) => (
              <Textarea
                key={name}
                label={TEXT[name]}
                maxLength={max}
                length={values[name]?.length ?? 0}
                error={errors[name]?.message}
                {...form.register(name)}
              />
            ))}
          </Card>
          <ItemSection courseId={course.id} kind="modules" items={moduleItems(course)} />
          <ItemSection courseId={course.id} kind="features" items={featureItems(course)} />
          <StepFooter
            step={3}
            courseId={course.id}
            isSaving={isSaving}
            error={errorMessage}
            leave={leave}
            onContinue={() => submit(() => router.push(editCoursePath(course.id, 4)))}
          />
        </>
      )}
    </WizardShell>
  );
}
