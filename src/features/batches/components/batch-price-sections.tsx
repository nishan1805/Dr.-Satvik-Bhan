"use client";

import Link from "next/link";
import { useWatch } from "react-hook-form";
import { Card, SegmentedControl, Select, Textarea, TextInput } from "@/components";
import { BATCH_LIMITS } from "@/constants";
import {
  COURSE_MODE_LABELS,
  LIVE_CLASS_ACCESS,
  LIVE_CLASS_ACCESS_LABELS,
  type CourseMode,
} from "@/constants/enum";
import { editCoursePath } from "@/constants/paths";
import { formatRupees, toOptions } from "@/lib/utils";
import { BATCH_FORM_MESSAGES as TEXT } from "@/messages";
import type { BatchFormState } from "../hooks/use-batches";

const ACCESS = toOptions<string>(LIVE_CLASS_ACCESS, LIVE_CLASS_ACCESS_LABELS, TEXT.notSet);

/** One of the course's modes, or why there is none to choose. */
function ModeChoice({ state, value }: { state: BatchFormState; value: string }) {
  const { course, terms, modes, pickMode } = state;
  if (!course) return <p className="text-sm text-subtle">{TEXT.modeNeedsCourse}</p>;
  if (terms && !modes.length) {
    return (
      <p className="text-sm text-subtle">
        {TEXT.noModes}{" "}
        <Link href={editCoursePath(course.id, 1)} className="font-medium text-brand-500">
          {TEXT.addModes}
        </Link>
      </p>
    );
  }
  return (
    <SegmentedControl
      label={TEXT.mode}
      options={modes.map((mode) => ({ value: mode, label: COURSE_MODE_LABELS[mode] }))}
      value={value}
      onChange={(mode) => pickMode(mode)}
    />
  );
}

/** Mode, venue (offline and hybrid) and how live classes are watched. */
export function ModeSection({ state }: { state: BatchFormState }) {
  const { form, change } = state;
  const [mode, venue, access] = useWatch({
    control: form.control,
    name: ["mode", "venue", "liveClassAccess"],
  });
  const { errors } = form.formState;
  return (
    <Card title={TEXT.modeCard}>
      <ModeChoice state={state} value={mode} />
      {errors.mode && (
        <p role="alert" className="text-xs text-danger">
          {errors.mode.message}
        </p>
      )}
      {(mode === "OFFLINE" || mode === "HYBRID") && (
        <Textarea
          label={TEXT.venue}
          length={venue.length}
          maxLength={BATCH_LIMITS.venue}
          error={errors.venue?.message}
          {...form.register("venue")}
        />
      )}
      <Select
        label={TEXT.liveAccess}
        value={access}
        options={ACCESS}
        onChange={(value) => change("liveClassAccess", value)}
      />
    </Card>
  );
}

/** What the course charges for the chosen mode right now. */
function courseFeeNote({ terms }: BatchFormState, mode: string): string | null {
  if (!terms || !mode) return null;
  if (terms.isFeeTba) return TEXT.courseFeeTba;
  const price = terms.modes.find((row) => row.mode === mode)?.feeInr;
  if (price == null) return null;
  return TEXT.courseFee(COURSE_MODE_LABELS[mode as CourseMode], formatRupees(price));
}

/** The batch's own price, filled from the course. */
export function FeeSection({ state }: { state: BatchFormState }) {
  const { form, terms } = state;
  const mode = useWatch({ control: form.control, name: "mode" });
  const { errors } = form.formState;
  const money = { compact: true, type: "number", inputMode: "decimal", min: 0 } as const;
  const note = courseFeeNote(state, mode);
  return (
    <Card title={TEXT.feeCard} hint={TEXT.emptyFee}>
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
          error={errors.originalFeeInr?.message}
          {...form.register("originalFeeInr")}
        />
      </div>
      {terms && (
        <div className="flex flex-col gap-1 text-xs text-subtle">
          {note && <p>{note}</p>}
          <p>{terms.allowInstalments ? TEXT.instalmentsOn : TEXT.instalmentsOff}</p>
        </div>
      )}
    </Card>
  );
}
