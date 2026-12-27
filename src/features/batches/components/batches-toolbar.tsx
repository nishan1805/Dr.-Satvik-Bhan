"use client";

import { FilterChips, SearchInput, Select, type FilterChip } from "@/components";
import { COURSE_MODES, COURSE_MODE_LABELS } from "@/constants/enum";
import type { BatchListQuery } from "@/constants/schema-batches";
import { CourseSelect, type ChosenCourse } from "@/features/courses/components/course-select";
import { toOptions } from "@/lib/utils";
import { BATCHES_MESSAGES as TEXT } from "@/messages";
import { useBatchesFilters } from "../hooks/use-batches";

const { filters: LABELS, chips: CHIPS } = TEXT;
const MODES = toOptions(COURSE_MODES, COURSE_MODE_LABELS, LABELS.any);
// Month 0 stands for batches whose start date is to be announced.
const MONTHS = [
  { value: "", label: LABELS.anyMonth },
  ...TEXT.months.map((label, index) => ({ value: String(index + 1), label })),
  { value: "0", label: TEXT.tba },
];

/** The filters in use, as removable chips. */
function useChips(query: BatchListQuery, course: ChosenCourse | null) {
  const { setFilters, isPending } = useBatchesFilters(query);
  const month = MONTHS.find((option) => option.value === String(query.month))?.label;
  const used: [string, string | undefined, Partial<BatchListQuery>][] = [
    ["q", query.q ? CHIPS.search(query.q) : undefined, { q: "" }],
    ["course", course && CHIPS.filter(LABELS.course, course.name), { courseId: undefined }],
    [
      "mode",
      query.mode && CHIPS.filter(LABELS.mode, COURSE_MODE_LABELS[query.mode]),
      { mode: undefined },
    ],
    ["month", month && CHIPS.filter(LABELS.month, month), { month: undefined }],
  ] as [string, string | undefined, Partial<BatchListQuery>][];
  const chips: FilterChip[] = used.flatMap(([key, label, patch]) =>
    label
      ? [{ key, label, removeLabel: CHIPS.remove(label), onRemove: () => setFilters(patch) }]
      : [],
  );
  const clear = () => setFilters({ q: "", courseId: undefined, mode: undefined, month: undefined });
  return { chips, clear, setFilters, isPending };
}

/** Search, the three filters and the chips above the table. */
export function BatchesToolbar({
  query,
  course,
}: {
  query: BatchListQuery;
  course: ChosenCourse | null;
}) {
  const { chips, clear, setFilters, isPending } = useChips(query, course);
  return (
    <div aria-busy={isPending}>
      <div className="flex flex-wrap items-center gap-2.5 p-4 sm:p-5">
        <SearchInput
          value={query.q}
          placeholder={TEXT.searchPlaceholder}
          onSearch={(q) => setFilters({ q })}
        />
        <CourseSelect
          variant="filter"
          label={LABELS.course}
          emptyLabel={LABELS.allCourses}
          selected={course}
          count={(option) => option.batchCount}
          onSelect={(picked) => setFilters({ courseId: picked?.id })}
        />
        <Select
          variant="filter"
          label={LABELS.mode}
          value={query.mode ?? ""}
          options={MODES}
          onChange={(value) => setFilters({ mode: (value || undefined) as BatchListQuery["mode"] })}
        />
        <Select
          variant="filter"
          label={LABELS.month}
          value={query.month === undefined ? "" : String(query.month)}
          options={MONTHS}
          onChange={(value) => setFilters({ month: value ? Number(value) : undefined })}
        />
      </div>
      <FilterChips chips={chips} clearLabel={CHIPS.clear} onClear={clear} />
    </div>
  );
}
