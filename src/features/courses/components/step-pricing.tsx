"use client";

import { useRouter } from "next/navigation";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { TextInput } from "@/components";
import { COURSES_API, editCoursePath } from "@/constants/paths";
import { coursePricingSchema } from "@/constants/schema-courses";
import { apiPatch } from "@/lib/api-client";
import { COURSE_FORM_MESSAGES as TEXT } from "@/messages";
import type { CourseDetail } from "@/modules/courses/course-editor.service";
import { useStepForm } from "../hooks/use-courses";
import { Card, StepFooter, SwitchRow, WizardShell } from "./wizard-shell";

type Values = {
  feeInr: string;
  originalFeeInr: string;
  allowInstalments: boolean;
  isFeeTba: boolean;
  checkoutUrl: string;
};

const toValues = (course: CourseDetail): Values => ({
  feeInr: String(course.feeInr ?? ""),
  originalFeeInr: String(course.originalFeeInr ?? ""),
  allowInstalments: course.allowInstalments,
  isFeeTba: course.isFeeTba,
  checkoutUrl: course.checkoutUrl ?? "",
});

/** The fee fields, the two switches and the checkout address. */
function PricingCards({ form }: { form: UseFormReturn<Values> }) {
  const [isFeeTba, allowInstalments] = useWatch({
    control: form.control,
    name: ["isFeeTba", "allowInstalments"],
  });
  const { errors } = form.formState;
  const set = (name: "isFeeTba" | "allowInstalments", value: boolean) =>
    form.setValue(name, value, { shouldDirty: true });
  const money = { compact: true, type: "number", inputMode: "decimal", min: 0 } as const;
  return (
    <>
      <Card title={TEXT.steps[1]}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextInput
            {...money}
            label={TEXT.fee}
            error={errors.feeInr?.message}
            {...form.register("feeInr")}
          />
          <TextInput
            {...money}
            label={TEXT.originalFee}
            hint={TEXT.originalFeeHint}
            error={errors.originalFeeInr?.message}
            {...form.register("originalFeeInr")}
          />
        </div>
        <SwitchRow
          label={TEXT.instalments}
          hint={TEXT.instalmentsHint}
          isOn={allowInstalments}
          onChange={(next) => set("allowInstalments", next)}
        />
        <SwitchRow
          label={TEXT.feeTba}
          hint={TEXT.feeTbaHint}
          isOn={isFeeTba}
          onChange={(next) => set("isFeeTba", next)}
        />
      </Card>
      <Card title={TEXT.checkout}>
        <TextInput
          compact
          type="url"
          label={TEXT.checkoutUrl}
          hint={TEXT.checkoutHint}
          placeholder="https://"
          error={errors.checkoutUrl?.message}
          {...form.register("checkoutUrl")}
        />
      </Card>
    </>
  );
}

/** Step 2: fees and where the student pays. */
export function StepPricing({ course }: { course: CourseDetail }) {
  const router = useRouter();
  const { form, submit, isSaving, errorMessage } = useStepForm<Values>({
    schema: coursePricingSchema,
    defaultValues: toValues(course),
    save: (values) => apiPatch(COURSES_API.course(course.id), values),
  });
  const { isDirty } = form.formState;
  const unsaved = { isDirty, isSaving, save: (then: () => void) => void submit(then) };
  return (
    <WizardShell step={2} course={course} unsaved={unsaved}>
      {(leave) => (
        <>
          <PricingCards form={form} />
          <StepFooter
            step={2}
            courseId={course.id}
            isSaving={isSaving}
            error={errorMessage}
            leave={leave}
            onContinue={() => submit(() => router.push(editCoursePath(course.id, 3)))}
          />
        </>
      )}
    </WizardShell>
  );
}
