"use client";

import { useRouter } from "next/navigation";
import { FileUpload, Icon, TextInput } from "@/components";
import { COURSE_UPLOADS, WEBSITE_COURSE_PATH } from "@/constants";
import { COURSES_API, editCoursePath } from "@/constants/paths";
import { courseSeoSchema } from "@/constants/schema-courses";
import { apiPatch } from "@/lib/api-client";
import { formatFileSize } from "@/lib/utils";
import { COURSE_FORM_MESSAGES as TEXT } from "@/messages";
import type { CourseDetail } from "@/modules/courses/course-editor.service";
import { faqItems, lectureItems } from "../course-items";
import { sendWithFile, useFileChange, useStepForm } from "../hooks/use-courses";
import { ItemSection } from "./item-section";
import { Card, StepFooter, WizardShell } from "./wizard-shell";

type Values = { slug: string; pageTitle: string };

function Brochure({
  saved,
  brochure,
}: {
  saved: CourseDetail["brochure"];
  brochure: ReturnType<typeof useFileChange>;
}) {
  const { change, error, pick } = brochure;
  const shown = change === undefined ? saved : change;
  return (
    <Card title={TEXT.brochure} hint={TEXT.brochureHint}>
      {shown ? (
        <div className="flex items-center gap-2 rounded-lg border border-line-soft py-1 pl-3 pr-1">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium text-text">{shown.name}</span>
            <span className="text-xs text-subtle">{formatFileSize(shown.size)}</span>
          </span>
          <button
            type="button"
            aria-label={TEXT.removeFile}
            onClick={() => pick(null)}
            className="flex size-11 items-center justify-center rounded-md text-danger hover:bg-hover"
          >
            <Icon name="trash" className="size-4" />
          </button>
        </div>
      ) : (
        <FileUpload
          accept={COURSE_UPLOADS.brochure.types.join(",")}
          labels={{ drop: TEXT.brochureDrop, browse: TEXT.browse, hint: TEXT.brochureHint }}
          onFiles={([file]) => file && pick(file)}
        />
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </Card>
  );
}

/** Step 4: free lectures, FAQs, brochure and the page address. */
export function StepExtras({ course }: { course: CourseDetail }) {
  const router = useRouter();
  const brochure = useFileChange("brochure");
  const { form, submit, isSaving, errorMessage } = useStepForm<Values>({
    schema: courseSeoSchema,
    defaultValues: { slug: course.slug ?? "", pageTitle: course.pageTitle ?? "" },
    save: (values) =>
      sendWithFile("brochure", brochure.change, (file) =>
        apiPatch(COURSES_API.course(course.id), { ...values, brochure: file }),
      ),
  });
  const { errors, isDirty } = form.formState;
  const unsaved = {
    isDirty: isDirty || brochure.change !== undefined,
    isSaving,
    save: (then: () => void) => void submit(then),
  };
  return (
    <WizardShell step={4} course={course} unsaved={unsaved}>
      {(leave) => (
        <>
          <ItemSection courseId={course.id} kind="lectures" items={lectureItems(course)} />
          <ItemSection courseId={course.id} kind="faqs" items={faqItems(course)} />
          <Brochure saved={course.brochure} brochure={brochure} />
          <Card title={TEXT.seo}>
            <TextInput
              compact
              label={TEXT.slug}
              hint={`${WEBSITE_COURSE_PATH}${course.slug ?? ""}`}
              error={errors.slug?.message}
              {...form.register("slug")}
            />
            <TextInput
              compact
              label={TEXT.pageTitle}
              hint={TEXT.pageTitleHint}
              placeholder={course.name}
              error={errors.pageTitle?.message}
              {...form.register("pageTitle")}
            />
          </Card>
          <StepFooter
            step={4}
            courseId={course.id}
            isSaving={isSaving}
            error={errorMessage}
            leave={leave}
            onContinue={() => submit(() => router.push(editCoursePath(course.id)))}
          />
        </>
      )}
    </WizardShell>
  );
}
