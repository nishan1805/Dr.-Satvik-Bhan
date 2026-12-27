"use client";

import { SearchSelect } from "@/components";
import type { CourseOption } from "@/constants/schema";
import { COURSES_MESSAGES } from "@/messages";
import { useCourseOptions } from "../hooks/use-courses";

export type ChosenCourse = { id: string; name: string };

/** The course dropdown of list filters and forms; `count` is shown beside each name. */
export function CourseSelect({
  variant,
  label,
  emptyLabel,
  selected,
  error,
  count,
  onSelect,
}: {
  variant: "filter" | "field";
  label: string;
  emptyLabel: string;
  selected: ChosenCourse | null;
  error?: string;
  count: (course: CourseOption) => number;
  onSelect: (course: ChosenCourse | null) => void;
}) {
  const state = useCourseOptions();
  const courses = state.courses.map((course) => ({
    value: course.id,
    label: course.name,
    meta: String(count(course)),
  }));
  // "No choice" is offered only while nothing is being searched for.
  const options = state.search ? courses : [{ value: "", label: emptyLabel }, ...courses];
  return (
    <SearchSelect
      variant={variant}
      label={label}
      valueLabel={selected?.name ?? emptyLabel}
      selected={selected?.id ?? ""}
      error={error}
      isOpen={state.isOpen}
      onOpenChange={state.onOpenChange}
      options={options}
      total={state.total}
      search={state.search}
      onSearch={state.setSearch}
      searchPlaceholder={COURSES_MESSAGES.searchPlaceholder}
      isLoading={state.isLoading}
      loadError={state.error}
      onSelect={(option) =>
        onSelect(option.value ? { id: option.value, name: option.label } : null)
      }
    />
  );
}
