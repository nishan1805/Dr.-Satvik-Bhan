"use client";

import { DatePicker, SearchInput, Select } from "@/components";
import { DATE_RANGES, DATE_RANGE_LABELS, type DateRange } from "@/constants/enum";
import { useLeadsFilters } from "@/features/leads/hooks/use-leads";
import { LEADS_MESSAGES } from "@/messages";
import type { LeadListQuery } from "@/constants/schema";
import { CourseSelect, type ChosenCourse } from "@/features/courses/components/course-select";

const RANGES = DATE_RANGES.map((value) => ({ value, label: DATE_RANGE_LABELS[value] }));

/** Search, course and date filters above the table. */
export function LeadsToolbar({
  query,
  course,
}: {
  query: LeadListQuery;
  course: ChosenCourse | null;
}) {
  const { setFilters, isPending } = useLeadsFilters(query);
  return (
    <div aria-busy={isPending} className="flex flex-wrap items-center gap-2.5 p-4 sm:p-5">
      <SearchInput
        value={query.q}
        placeholder={LEADS_MESSAGES.searchPlaceholder}
        onSearch={(q) => setFilters({ q })}
      />
      <CourseSelect
        count={(course) => course.leadCount}
        variant="filter"
        label={LEADS_MESSAGES.course}
        emptyLabel={LEADS_MESSAGES.allCourses}
        selected={course}
        onSelect={(next) => setFilters({ course: next?.id })}
      />
      <Select
        variant="filter"
        label={LEADS_MESSAGES.dates}
        value={query.range}
        options={RANGES}
        onChange={(range) => setFilters({ range: range as DateRange })}
      />
      {query.range === "custom" && (
        <>
          <DatePicker
            variant="filter"
            clearable
            label={LEADS_MESSAGES.from}
            value={query.from}
            onChange={(from) => setFilters({ from })}
          />
          <DatePicker
            variant="filter"
            clearable
            label={LEADS_MESSAGES.to}
            value={query.to}
            min={query.from}
            onChange={(to) => setFilters({ to })}
          />
        </>
      )}
    </div>
  );
}
