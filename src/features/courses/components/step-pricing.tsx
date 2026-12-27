"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { TextInput } from "@/components";
import { COURSE_MODE_LABELS, type CourseMode } from "@/constants/enum";
import { COURSES_API, editCoursePath } from "@/constants/paths";
import { coursePricingSchema } from "@/constants/schema-courses";
import { apiPatch } from "@/lib/api-client";
import { COURSE_FORM_MESSAGES as TEXT } from "@/messages";
import type { CourseDetail } from "@/modules/courses/course-editor.service";
import { useStepForm } from "../hooks/use-courses";
import { Card, StepFooter, SwitchRow, WizardShell } from "./wizard-shell";

type ModeFee = { mode: CourseMode; feeInr: string; originalFeeInr: string };
type Values = {
  fees: ModeFee[];
  allowInstalments: boolean;
  isFeeTba: boolean;
  checkoutUrl: string;
};

const toValues = (course: CourseDetail): Values => ({
  fees: course.modes.map(({ mode, feeInr, originalFeeInr }) => ({
    mode,
    feeInr: String(feeInr ?? ""),
    originalFeeInr: String(originalFeeInr ?? ""),
  })),
  allowInstalments: course.allowInstalments,
  isFeeTba: course.isFeeTba,
  checkoutUrl: course.checkoutUrl ?? "",
});

/** A fee and an original fee for each mode chosen in step 1. */
function ModeFees({ form, courseId }: { form: UseFormReturn<Values>; courseId: string }) {
  const { errors } = form.formState;
  const rows = form.getValues("fees");
  const money = { compact: true, type: "number", inputMode: "decimal", min: 0 } as const;
  if (!rows.length) {
    return (
      <p className="text-sm text-subtle">
        {TEXT.noModes}{" "}
        <Link href={editCoursePath(courseId, 1)} className="font-medium text-brand-500">
          {TEXT.chooseModes}
        </Link>
      </p>
    );
  }
  return rows.map(({ mode }, index) => (
    <div key={mode} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <TextInput
        {...money}
        label={TEXT.modeFee(COURSE_MODE_LABELS[mode])}
        error={errors.fees?.[index]?.feeInr?.message}
        {...form.register(`fees.${index}.feeInr`)}
      />
      <TextInput
        {...money}
        label={TEXT.modeOriginalFee(COURSE_MODE_LABELS[mode])}
        hint={index === 0 ? TEXT.originalFeeHint : undefined}
        error={errors.fees?.[index]?.originalFeeInr?.message}
        {...form.register(`fees.${index}.originalFeeInr`)}
      />
    </div>
  ));
}

/** The fee fields, the two switches and the checkout address. */
function PricingCards({ form, courseId }: { form: UseFormReturn<Values>; courseId: string }) {
  const [isFeeTba, allowInstalments] = useWatch({
    control: form.control,
    name: ["isFeeTba", "allowInstalments"],
  });
  const { errors } = form.formState;
  const set = (name: "isFeeTba" | "allowInstalments", value: boolean) =>
    form.setValue(name, value, { shouldDirty: true });
  return (
    <>
      <Card title={TEXT.steps[1]}>
        <ModeFees form={form} courseId={courseId} />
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
          <PricingCards form={form} courseId={course.id} />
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
