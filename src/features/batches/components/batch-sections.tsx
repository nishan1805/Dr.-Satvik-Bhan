"use client";

import { useWatch } from "react-hook-form";
import {
  Card,
  DatePicker,
  DayPicker,
  SegmentedControl,
  SwitchRow,
  TextInput,
  TimePicker,
} from "@/components";
import { BATCH_STATUSES, BATCH_STATUS_LABELS, WEEKDAYS, WEEKDAY_LABELS } from "@/constants/enum";
import { CourseSelect } from "@/features/courses/components/course-select";
import { BATCH_FORM_MESSAGES as TEXT } from "@/messages";
import type { BatchFormState } from "../hooks/use-batches";

const DAYS = WEEKDAYS.map((value) => ({ value, label: WEEKDAY_LABELS[value] }));
const STATUSES = BATCH_STATUSES.map((value) => ({ value, label: BATCH_STATUS_LABELS[value] }));
const TIMES = [
  { name: "classStartTime", label: TEXT.classStarts },
  { name: "classEndTime", label: TEXT.classEnds },
] as const;

/** Which course the batch runs, and what it is called. */
export function CourseSection({ state }: { state: BatchFormState }) {
  const { errors } = state.form.formState;
  return (
    <Card title={TEXT.courseCard}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <CourseSelect
          variant="field"
          label={TEXT.course}
          emptyLabel={TEXT.chooseCourse}
          selected={state.course}
          error={errors.courseId?.message}
          count={(course) => course.batchCount}
          onSelect={(course) => void state.pickCourse(course)}
        />
        <TextInput
          compact
          required
          label={TEXT.name}
          placeholder={TEXT.namePlaceholder}
          hint={TEXT.nameHint}
          error={errors.name?.message}
          {...state.form.register("name")}
        />
      </div>
    </Card>
  );
}

/** Start date, the course's duration, class days and class times. */
export function DatesSection({ state }: { state: BatchFormState }) {
  const { form, change, course, terms } = state;
  const values = useWatch({ control: form.control });
  const { errors } = form.formState;
  return (
    <Card title={TEXT.datesCard}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <DatePicker
            clearable
            label={TEXT.startDate}
            value={values.startDate || undefined}
            error={errors.startDate?.message}
            onChange={(day) => change("startDate", day ?? "")}
          />
          <p className="text-[11px] text-subtle">{TEXT.startDateHint}</p>
        </div>
        <TextInput
          compact
          disabled
          label={TEXT.duration}
          hint={TEXT.durationHint}
          value={course ? (terms?.durationLabel ?? "") : TEXT.durationEmpty}
          readOnly
        />
      </div>
      <DayPicker
        label={TEXT.classDays}
        options={DAYS}
        values={values.classDays ?? []}
        onChange={(days) => form.setValue("classDays", days, { shouldDirty: true })}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {TIMES.map(({ name, label }) => (
          <TimePicker
            key={name}
            label={label}
            emptyLabel={TEXT.timeTba}
            value={values[name] ?? ""}
            error={errors[name]?.message}
            onChange={(time) => change(name, time)}
          />
        ))}
      </div>
    </Card>
  );
}

/** The label on the website and where the batch is shown. */
export function StatusSection({ state }: { state: BatchFormState }) {
  const { form, change } = state;
  const [status, isVisible, showOnUpcoming] = useWatch({
    control: form.control,
    name: ["status", "isVisible", "showOnUpcoming"],
  });
  const set = (name: "isVisible" | "showOnUpcoming", value: boolean) =>
    form.setValue(name, value, { shouldDirty: true });
  return (
    <Card title={TEXT.statusCard} hint={TEXT.statusHint}>
      <SegmentedControl
        label={TEXT.status}
        options={STATUSES}
        value={status}
        onChange={(value) => change("status", value)}
      />
      <SwitchRow label={TEXT.visible} isOn={isVisible} onChange={(on) => set("isVisible", on)} />
      <SwitchRow
        label={TEXT.onUpcoming}
        isOn={showOnUpcoming}
        onChange={(on) => set("showOnUpcoming", on)}
      />
    </Card>
  );
}
