"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { QUERY_KEYS } from "@/constants";
import type { CourseMode } from "@/constants/enum";
import { BATCHES_API, COURSES_API } from "@/constants/paths";
import { batchSchema, type BatchListQuery } from "@/constants/schema-batches";
import type { ChosenCourse } from "@/features/courses/components/course-select";
import { apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { useApiAction, useListFilters } from "@/lib/use-list";
import { useSchemaForm } from "@/lib/use-schema-form";
import type { Batch } from "@/modules/batches/batches.service";
import type { CourseTerms } from "@/modules/courses/courses.service";
import { batchesHref } from "../batches-url";

export function useBatchesFilters(query: BatchListQuery) {
  return useListFilters((patch: Partial<BatchListQuery>) => batchesHref(query, patch));
}

/** A batch change; the course dropdowns show batch counts, so they are read again. */
export function useBatchAction({ inForm = false } = {}) {
  return useApiAction({ inForm, queryKeys: [QUERY_KEYS.courseOptions] });
}

export type BatchFormValues = {
  courseId: string;
  name: string;
  startDate: string;
  classDays: string[];
  classStartTime: string;
  classEndTime: string;
  mode: string;
  feeInr: string;
  originalFeeInr: string;
  venue: string;
  liveClassAccess: string;
  status: string;
  isVisible: boolean;
  showOnUpcoming: boolean;
};

const toValues = (batch: Batch | null): BatchFormValues => ({
  courseId: batch?.courseId ?? "",
  name: batch?.name ?? "",
  startDate: batch?.startDate ?? "",
  classDays: batch?.classDays ?? [],
  classStartTime: batch?.classStartTime ?? "",
  classEndTime: batch?.classEndTime ?? "",
  mode: batch?.mode ?? "",
  feeInr: String(batch?.feeInr ?? ""),
  originalFeeInr: String(batch?.originalFeeInr ?? ""),
  venue: batch?.venue ?? "",
  liveClassAccess: batch?.liveClassAccess ?? "",
  status: batch?.status ?? "UPCOMING",
  isVisible: batch?.isVisible ?? true,
  showOnUpcoming: batch?.showOnUpcoming ?? true,
});

const readTerms = (courseId: string) => ({
  queryKey: [QUERY_KEYS.courseTerms, courseId],
  queryFn: () => apiGet<CourseTerms>(COURSES_API.course(courseId)),
});

/** The chosen course's terms; the edit page already has those of the saved course. */
function useCourseTerms(courseId: string, saved: CourseTerms | null): CourseTerms | null {
  const { data } = useQuery({
    ...readTerms(courseId),
    enabled: Boolean(courseId),
    initialData:
      saved && saved.id === courseId ? { ok: true as const, message: "", data: saved } : undefined,
  });
  return data?.ok ? data.data : null;
}

type BatchFormApi = UseFormReturn<BatchFormValues>;

/** Changes a field that has no input of its own to register. */
const changer = (form: BatchFormApi) => (name: keyof BatchFormValues, value: string) =>
  form.setValue(name, value, { shouldDirty: true, shouldValidate: form.formState.isSubmitted });

/**
 * Choosing a course or a mode fills the fee from the course; after that it can be
 * changed by hand.
 */
function useFeeFill(form: BatchFormApi, terms: CourseTerms | null, savedName: string) {
  const queries = useQueryClient();
  const [courseName, setCourseName] = useState(savedName);
  const change = changer(form);

  const pickMode = (mode: string, from: CourseTerms | null = terms) => {
    change("mode", mode);
    const price = from?.isFeeTba ? undefined : from?.modes.find((row) => row.mode === mode);
    change("feeInr", String(price?.feeInr ?? ""));
    change("originalFeeInr", String(price?.originalFeeInr ?? ""));
  };

  const pickCourse = async (course: ChosenCourse | null) => {
    change("courseId", course?.id ?? "");
    setCourseName(course?.name ?? "");
    if (!course) return pickMode("", null);
    const result = await queries.fetchQuery(readTerms(course.id));
    // A later pick wins over an answer that arrives late.
    if (!result.ok || form.getValues("courseId") !== course.id) return;
    const current = form.getValues("mode") as CourseMode;
    const offered = result.data.modes.map((row) => row.mode);
    pickMode(offered.includes(current) ? current : (offered[0] ?? ""), result.data);
  };

  return { courseName, change, pickCourse, pickMode };
}

/** The saved mode stays selectable on its own course, even when the course dropped it. */
function modeChoices(batch: Batch | null, courseId: string, terms: CourseTerms | null) {
  const offered: CourseMode[] = terms?.modes.map((row) => row.mode) ?? [];
  const isDropped = batch && batch.courseId === courseId && !offered.includes(batch.mode);
  return isDropped ? [...offered, batch.mode] : offered;
}

/** The add or edit form of a batch. */
export function useBatchForm(batch: Batch | null, savedTerms: CourseTerms | null) {
  const action = useBatchAction({ inForm: true });
  const state = useSchemaForm<BatchFormValues>({
    schema: batchSchema,
    defaultValues: toValues(batch),
    action,
    save: (values) =>
      batch ? apiPatch(BATCHES_API.batch(batch.id), values) : apiPost(BATCHES_API.list, values),
  });
  const courseId = useWatch({ control: state.form.control, name: "courseId" });
  const terms = useCourseTerms(courseId, savedTerms);
  const { courseName, ...fill } = useFeeFill(state.form, terms, batch?.courseName ?? "");
  const course = courseId ? { id: courseId, name: courseName } : null;
  return { ...state, ...fill, course, terms, modes: modeChoices(batch, courseId, terms) };
}
export type BatchFormState = ReturnType<typeof useBatchForm>;
