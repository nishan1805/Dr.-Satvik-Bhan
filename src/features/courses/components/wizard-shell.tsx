"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button, Icon, Modal, ModalFooter, PageHeader, Toggle } from "@/components";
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

function Crumbs({ name, onLeave }: { name: string; onLeave: (href: string) => void }) {
  return (
    <nav aria-label={TEXT.breadcrumb} className="flex items-center gap-2 text-xs">
      <button
        type="button"
        className="min-h-11 text-subtle hover:text-text sm:min-h-8"
        onClick={() => onLeave(COURSES_PATH)}
      >
        {COURSES_MESSAGES.title}
      </button>
      <Icon name="chevron-left" className="size-3 rotate-180 text-subtle" />
      <span aria-current="page" className="truncate font-medium text-text">
        {name}
      </span>
    </nav>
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
      <Crumbs name={course?.name ?? TEXT.addCrumb} onLeave={leave} />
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

/** A white block of the wizard with its heading. */
export function Card({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line-soft bg-white p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          {hint && <p className="text-xs text-subtle">{hint}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

/** A labelled on / off setting with its explanation. */
export function SwitchRow({
  label,
  hint,
  isOn,
  onChange,
}: {
  label: string;
  hint: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line-soft pt-3">
      <div className="flex flex-col">
        <span className="text-sm font-medium text-text">{label}</span>
        <span className="text-xs text-subtle">{hint}</span>
      </div>
      <Toggle label={label} isOn={isOn} onChange={onChange} />
    </div>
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
