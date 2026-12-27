"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Breadcrumb, Button, Modal, ModalFooter, PageHeader } from "@/components";
import { COURSES_PATH, editCoursePath } from "@/constants/paths";
import { COURSE_FORM_MESSAGES as TEXT, COURSES_MESSAGES } from "@/messages";

export type WizardCourse = { id: string; name: string; status: string };

/** What the step on screen has not saved yet, and how to save it. */
export type Unsaved = { isDirty: boolean; isSaving: boolean; save: (then: () => void) => void };

/** The last step is the course's review page, which has no number in its address. */
const stepHref = (courseId: string, step: number) =>
  editCoursePath(courseId, step === TEXT.steps.length ? undefined : step);

/** On a phone the steps sit in one row; the current one is brought into view. */
function showStep(item: HTMLLIElement | null): void {
  const row = item?.parentElement;
  if (item && row) row.scrollLeft = item.offsetLeft - row.offsetLeft;
}

function StepRail({
  step,
  course,
  onLeave,
}: {
  step: number;
  course: WizardCourse | null;
  onLeave: (href: string) => void;
}) {
  return (
    <nav
      aria-label={TEXT.stepsLabel}
      className="h-fit rounded-xl border border-line-soft bg-white p-3 lg:w-64 lg:shrink-0"
    >
      <ol className="flex gap-1 overflow-x-auto lg:flex-col">
        {TEXT.steps.map((label, index) => {
          const number = index + 1;
          const isCurrent = number === step;
          return (
            <li key={label} ref={isCurrent ? showStep : undefined} className="shrink-0">
              <button
                type="button"
                aria-current={isCurrent ? "step" : undefined}
                disabled={!course || isCurrent}
                onClick={() => course && onLeave(stepHref(course.id, number))}
                className={`flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 text-left text-[13px] ${isCurrent ? "bg-brand-50 font-semibold text-brand-500" : "text-text enabled:hover:bg-hover disabled:text-subtle"}`}
              >
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${isCurrent ? "bg-brand-500 text-white" : "border border-line-soft"}`}
                >
                  {number}
                </span>
                <span className="whitespace-nowrap">{label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function ExitDialog({
  unsaved,
  onDiscard,
  onSave,
  onClose,
}: {
  unsaved: Unsaved;
  onDiscard: () => void;
  onSave: () => void;
  onClose: () => void;
}) {
  return (
    <Modal title={TEXT.exitTitle} onClose={() => !unsaved.isSaving && onClose()}>
      <p className="px-6 py-5 text-sm text-text">{TEXT.exitBody}</p>
      <ModalFooter>
        <Button variant="secondary" size="medium" disabled={unsaved.isSaving} onClick={onDiscard}>
          {TEXT.discard}
        </Button>
        <Button variant="secondary" size="medium" disabled={unsaved.isSaving} onClick={onClose}>
          {TEXT.keepEditing}
        </Button>
        <Button size="medium" disabled={unsaved.isSaving} onClick={onSave}>
          {unsaved.isSaving ? TEXT.saving : TEXT.saveAndLeave}
        </Button>
      </ModalFooter>
    </Modal>
  );
}

/**
 * Heading, step list and the step itself. Leaving with something unsaved asks first.
 * `children` is given `leave`, for its own links.
 */
export function WizardShell({
  step,
  course,
  lastSaved,
  unsaved,
  children,
}: {
  step: number;
  course: WizardCourse | null;
  lastSaved?: string;
  unsaved?: Unsaved;
  children: (leave: (href: string) => void) => ReactNode;
}) {
  const router = useRouter();
  const [target, setTarget] = useState<string | null>(null);
  const isNew = !course || course.status === "DRAFT";
  const leave = (href: string) => (unsaved?.isDirty ? setTarget(href) : router.push(href));
  const go = () => target && router.push(target);
  return (
    <main className="flex flex-col gap-4 p-4 pb-24 sm:p-8 sm:pb-24">
      <Breadcrumb
        label={TEXT.breadcrumb}
        parent={COURSES_MESSAGES.title}
        current={course?.name ?? TEXT.addCrumb}
        onParent={() => leave(COURSES_PATH)}
      />
      <PageHeader
        title={isNew ? TEXT.addTitle : TEXT.editTitle}
        intro={lastSaved ? TEXT.lastSaved(lastSaved) : isNew ? TEXT.addIntro : undefined}
        action={
          <Button variant="secondary" size="medium" onClick={() => leave(COURSES_PATH)}>
            {TEXT.saveAndExit}
          </Button>
        }
      />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <StepRail step={step} course={course} onLeave={leave} />
        <div className="flex min-w-0 flex-1 flex-col gap-4">{children(leave)}</div>
      </div>
      {target && unsaved && (
        <ExitDialog
          unsaved={unsaved}
          onDiscard={go}
          onSave={() => unsaved.save(go)}
          onClose={() => setTarget(null)}
        />
      )}
    </main>
  );
}

/** Back and "Save and continue" under a step. */
export function StepFooter({
  step,
  courseId,
  isSaving,
  error,
  leave,
  onContinue,
}: {
  step: number;
  courseId: string | null;
  isSaving: boolean;
  error?: string;
  leave: (href: string) => void;
  onContinue: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex justify-between gap-3">
        {step > 1 && courseId && (
          <Button
            variant="secondary"
            size="medium"
            onClick={() => leave(editCoursePath(courseId, step - 1))}
          >
            {TEXT.back}
          </Button>
        )}
        <Button
          size="medium"
          className="ml-auto"
          disabled={isSaving}
          aria-busy={isSaving}
          onClick={onContinue}
        >
          {isSaving ? TEXT.saving : TEXT.continue}
        </Button>
      </div>
    </div>
  );
}
