"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { DefaultValues, FieldValues } from "react-hook-form";
import type { z } from "zod";
import {
  COURSE_LIMITS,
  COURSE_UPLOADS,
  QUERY_KEYS,
  SEARCH_DEBOUNCE_MS,
  type CourseFileKind,
} from "@/constants";
import { ERROR_CODES } from "@/constants/enum";
import { COURSES_API } from "@/constants/paths";
import type { CourseOption } from "@/constants/schema";
import type { CourseListQuery } from "@/constants/schema-courses";
import type { UploadTarget } from "@/constants/schema-gallery";
import { apiGetList, apiPost, apiUploadFile } from "@/lib/api-client";
import { useApiAction, useDebouncedValue, useListFilters } from "@/lib/use-list";
import { useSchemaForm } from "@/lib/use-schema-form";
import { COURSE_FORM_MESSAGES, COURSE_VALIDATION } from "@/messages";
import type { ApiError, ApiResponse } from "@/types";
import { coursesHref } from "../courses-url";

export function useCoursesFilters(query: CourseListQuery) {
  return useListFilters((patch: Partial<CourseListQuery>) => coursesHref(query, patch));
}

/** A course change; the course dropdowns are read again afterwards. */
export function useCourseAction({ inForm = false } = {}) {
  return useApiAction({ inForm, queryKeys: [QUERY_KEYS.courseOptions] });
}

/** A picked file (new), null (remove the saved one) or undefined (leave it). */
export type FileChange = File | null | undefined;
export type UploadedFile = { path: string; fileName: string } | null | undefined;

const failure = (code: string, message: string): ApiError => ({
  ok: false,
  message,
  error: { code },
});

/** Why this file cannot be uploaded, or undefined when it can. */
function fileProblem(kind: CourseFileKind, file: File): string | undefined {
  const { types, maxBytes } = COURSE_UPLOADS[kind];
  if (!(types as readonly string[]).includes(file.type)) return COURSE_VALIDATION.fileType;
  return file.size > maxBytes ? COURSE_VALIDATION.fileSize : undefined;
}

/** The file picked on a step, checked before it is kept. */
export function useFileChange(kind: CourseFileKind) {
  const [change, setChange] = useState<FileChange>(undefined);
  const [error, setError] = useState<string>();
  const pick = (file: File | null) => {
    const problem = file ? fileProblem(kind, file) : undefined;
    setError(problem);
    if (!problem) setChange(file);
  };
  return { change, error, pick };
}

/** Puts a new file into storage first, then sends the request with where it went. */
export async function sendWithFile(
  kind: CourseFileKind,
  change: FileChange,
  send: (file: UploadedFile) => Promise<ApiResponse<unknown>>,
): Promise<ApiResponse<unknown>> {
  if (!change) return send(change);
  const upload = { kind, type: change.type, size: change.size };
  const target = await apiPost<UploadTarget>(COURSES_API.uploadUrls, upload);
  if (!target.ok) return target;
  if (!(await apiUploadFile(target.data.url, change))) {
    return failure(ERROR_CODES.network, COURSE_FORM_MESSAGES.uploadFailed);
  }
  const fileName = change.name.slice(0, COURSE_LIMITS.fileName);
  return send({ path: target.data.path, fileName });
}

/** The form of a wizard step. */
export function useStepForm<Values extends FieldValues>(options: {
  schema: z.ZodType;
  defaultValues: DefaultValues<Values>;
  save: (values: Values) => Promise<ApiResponse<unknown>>;
}) {
  return useSchemaForm<Values>({ ...options, action: useCourseAction({ inForm: true }) });
}

/** Course options, loaded when the dropdown opens and searched on the server. */
export function useCourseOptions() {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const settled = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const { data, isFetching } = useQuery({
    queryKey: [QUERY_KEYS.courseOptions, settled],
    queryFn: () =>
      apiGetList<CourseOption>(`${COURSES_API.list}?${new URLSearchParams({ q: settled })}`),
    enabled: isOpen,
    placeholderData: keepPreviousData,
  });
  const onOpenChange = (next: boolean) => {
    setIsOpen(next);
    if (!next) setSearch("");
  };
  return {
    isOpen,
    onOpenChange,
    search,
    setSearch,
    courses: data?.ok ? data.data : [],
    total: data?.ok ? data.meta.total : 0,
    error: data && !data.ok ? data.message : undefined,
    isLoading: isFetching || settled !== search.trim(),
  };
}
