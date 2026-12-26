"use client";

import { SearchInput, Select } from "@/components";
import {
  COURSE_CATEGORIES,
  COURSE_CATEGORY_LABELS,
  COURSE_LANGUAGES,
  COURSE_LANGUAGE_LABELS,
  COURSE_MODES,
  COURSE_MODE_LABELS,
  STUDENT_TYPES,
  STUDENT_TYPE_LABELS,
} from "@/constants/enum";
import type { CourseListQuery } from "@/constants/schema-courses";
import { toOptions } from "@/lib/utils";
import { COURSES_MESSAGES as TEXT } from "@/messages";
import { useCoursesFilters } from "../hooks/use-courses";

const ANY = { value: "", label: TEXT.filters.any };

const FILTERS = [
  {
    key: "category",
    options: toOptions(COURSE_CATEGORIES, COURSE_CATEGORY_LABELS, TEXT.filters.any),
  },
  { key: "mode", options: toOptions(COURSE_MODES, COURSE_MODE_LABELS, TEXT.filters.any) },
  {
    key: "language",
    options: toOptions(COURSE_LANGUAGES, COURSE_LANGUAGE_LABELS, TEXT.filters.any),
  },
  { key: "student", options: toOptions(STUDENT_TYPES, STUDENT_TYPE_LABELS, TEXT.filters.any) },
] as const;

// The year filter sits after category and mode, as in the design.
const YEAR_AFTER = 2;

/** Search and the five filters above the table. */
export function CoursesToolbar({ query, years }: { query: CourseListQuery; years: number[] }) {
  const { setFilters, isPending } = useCoursesFilters(query);
  const yearOptions = [ANY, ...years.map((year) => ({ value: String(year), label: String(year) }))];
  return (
    <div aria-busy={isPending} className="flex flex-wrap items-center gap-2.5 p-4 sm:p-5">
      <SearchInput
        value={query.q}
        placeholder={TEXT.searchPlaceholder}
        onSearch={(q) => setFilters({ q })}
      />
      {FILTERS.slice(0, YEAR_AFTER).map(({ key, options }) => (
        <Select
          key={key}
          variant="filter"
          label={TEXT.filters[key]}
          value={query[key] ?? ""}
          options={options}
          onChange={(value) => setFilters({ [key]: value || undefined })}
        />
      ))}
      <Select
        variant="filter"
        label={TEXT.filters.year}
        value={query.year ? String(query.year) : ""}
        options={yearOptions}
        onChange={(value) => setFilters({ year: value ? Number(value) : undefined })}
      />
      {FILTERS.slice(YEAR_AFTER).map(({ key, options }) => (
        <Select
          key={key}
          variant="filter"
          label={TEXT.filters[key]}
          value={query[key] ?? ""}
          options={options}
          onChange={(value) => setFilters({ [key]: value || undefined })}
        />
      ))}
    </div>
  );
}
