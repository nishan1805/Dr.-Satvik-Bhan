"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components";
import { COURSE_STATUSES, type CourseStatus } from "@/constants/enum";
import { COURSES_API, COURSES_PATH, editCoursePath } from "@/constants/paths";
import { apiPatch } from "@/lib/api-client";
import { COURSE_REVIEW_MESSAGES as TEXT } from "@/messages";
import type { CourseDetail } from "@/modules/courses/course-editor.service";
import { useCourseAction } from "../hooks/use-courses";
import { Card, SwitchRow, WizardShell } from "./wizard-shell";

/** A new course cannot be closed before it has ever been open. */
const DRAFT_CHOICES: CourseStatus[] = ["PUBLISHED", "UPCOMING", "DRAFT"];

function StatusChoice({
  status,
  isChosen,
  onChoose,
}: {
  status: CourseStatus;
  isChosen: boolean;
  onChoose: () => void;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${isChosen ? "border-brand-500 bg-brand-50" : "border-line-soft"}`}
    >
      <input
        type="radio"
        name="status"
        checked={isChosen}
        onChange={onChoose}
        className="mt-1 accent-brand-500"
      />
      <span className="flex flex-col">
        <span className="text-sm font-medium text-text">{TEXT.options[status].label}</span>
        <span className="text-xs text-subtle">{TEXT.options[status].hint}</span>
      </span>
    </label>
  );
}

function Missing({ course, leave }: { course: CourseDetail; leave: (href: string) => void }) {
  if (!course.missing.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-warning-soft p-3 text-sm text-warning-strong">
      <span className="font-medium">{TEXT.missing}</span>
      {course.missing.map(({ field, label, step }) => (
        <button
          key={field}
          type="button"
          onClick={() => leave(editCoursePath(course.id, step))}
          className="min-h-11 rounded-md border border-current px-2.5 text-xs font-medium sm:min-h-8"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** Where the course goes live, and whether the home page features it. */
function useSettings(course: CourseDetail) {
  const isNew = course.status === "DRAFT";
  const [status, setStatus] = useState<CourseStatus>(isNew ? "PUBLISHED" : course.status);
  const [isFeaturedHome, setIsFeaturedHome] = useState(course.isFeaturedHome);
  const action = useCourseAction({ inForm: true });
  const save = async (then: () => void, isStatusKept = false) => {
    // Publishing a draft also shows it, even if it was switched off earlier.
    const isVisible = isNew && status !== "DRAFT" ? true : undefined;
    const change = isStatusKept ? { isFeaturedHome } : { status, isFeaturedHome, isVisible };
    const result = await action.run(() => apiPatch(COURSES_API.status(course.id), change));
    if (result.ok) then();
  };
  const isDirty = isFeaturedHome !== course.isFeaturedHome || (!isNew && status !== course.status);
  return { isNew, status, setStatus, isFeaturedHome, setIsFeaturedHome, action, save, isDirty };
}

/** The status choices and "Feature on homepage". */
function SettingsCard({ settings }: { settings: ReturnType<typeof useSettings> }) {
  const statuses = settings.isNew ? DRAFT_CHOICES : COURSE_STATUSES;
  return (
    <Card title={TEXT.settings} hint={TEXT.settingsIntro}>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {statuses.map((status) => (
          <StatusChoice
            key={status}
            status={status}
            isChosen={settings.status === status}
            onChoose={() => settings.setStatus(status)}
          />
        ))}
      </div>
      <SwitchRow
        label={TEXT.featured}
        hint={TEXT.featuredHint}
        isOn={settings.isFeaturedHome}
        onChange={settings.setIsFeaturedHome}
      />
    </Card>
  );
}

/** The review step with its publish settings. `summary` is rendered on the server. */
export function ReviewStep({
  course,
  lastSaved,
  summary,
}: {
  course: CourseDetail;
  lastSaved: string;
  summary: React.ReactNode;
}) {
  const settings = useSettings(course);
  const router = useRouter();
  const { isNew, action, save } = settings;
  const unsaved = {
    isDirty: settings.isDirty,
    isSaving: action.isPending,
    // Leaving must never publish a draft: only "Publish course" does that.
    save: (then: () => void) => void save(then, isNew),
  };
  const label = isNew && settings.status !== "DRAFT" ? TEXT.publish : TEXT.save;
  return (
    <WizardShell step={5} course={course} lastSaved={lastSaved} unsaved={unsaved}>
      {(leave) => (
        <>
          <Missing course={course} leave={leave} />
          {summary}
          <SettingsCard settings={settings} />
          {action.errorMessage && (
            <p role="alert" className="rounded-lg bg-danger-soft p-3 text-sm text-danger">
              {action.errorMessage}
            </p>
          )}
          <div className="flex justify-between gap-3">
            <Button variant="secondary" size="medium" onClick={() => leave(COURSES_PATH)}>
              {TEXT.cancel}
            </Button>
            <Button
              size="medium"
              disabled={action.isPending}
              onClick={() => void save(() => router.push(COURSES_PATH))}
            >
              {action.isPending ? TEXT.saving : label}
            </Button>
          </div>
        </>
      )}
    </WizardShell>
  );
}
