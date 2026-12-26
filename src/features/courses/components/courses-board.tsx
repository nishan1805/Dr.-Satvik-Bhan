"use client";

import Link from "next/link";
import { useState } from "react";
import {
  BULK_ACTION_CLASS,
  BulkActionBar,
  buttonClasses,
  ConfirmDialog,
  DataTable,
  EmptyState,
  Icon,
  Pagination,
} from "@/components";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { API_V1_PATH, COURSES_API, COURSES_PATH } from "@/constants/paths";
import type { CourseListQuery } from "@/constants/schema-courses";
import { apiDelete, apiPatch, apiPost } from "@/lib/api-client";
import { COURSES_MESSAGES as TEXT } from "@/messages";
import type { CoursePage, CourseSummary } from "@/modules/courses/courses.service";
import { coursesHref } from "../courses-url";
import { useCourseAction, useCoursesFilters } from "../hooks/use-courses";
import { courseColumns, type CourseActions } from "./courses-table";

function NoCourses({ query }: { query: CourseListQuery }) {
  // Page size is not a filter, so it does not count.
  const isFiltered = coursesHref(query, { pageSize: DEFAULT_PAGE_SIZE }) !== COURSES_PATH;
  if (!isFiltered) return <EmptyState message={TEXT.noneYet} />;
  const reset = (
    <Link href={COURSES_PATH} className={buttonClasses("secondary", "medium")}>
      {TEXT.resetFilters}
    </Link>
  );
  return <EmptyState message={TEXT.empty} action={reset} />;
}

function DeleteCoursesDialog({
  courses,
  onClose,
  onDeleted,
}: {
  courses: CourseSummary[];
  onClose: () => void;
  onDeleted: () => void;
}) {
  const action = useCourseAction({ inForm: true });
  const count = courses.length;
  const remove = async () => {
    const ids = courses.map((course) => course.id);
    const result = await action.run(() => apiDelete(COURSES_API.bulk, { ids }));
    if (result.ok) onDeleted();
  };
  return (
    <ConfirmDialog
      tone="danger"
      title={TEXT.deleteTitle(count)}
      description={count === 1 ? TEXT.deleteOne(courses[0].name) : TEXT.deleteMany(count)}
      error={action.errorMessage}
      labels={{ confirm: TEXT.confirmDelete, pending: TEXT.deleting, cancel: TEXT.cancel }}
      isPending={action.isPending}
      onConfirm={remove}
      onClose={onClose}
    />
  );
}

function SelectionBar({
  courses,
  onClear,
  onDelete,
}: {
  courses: CourseSummary[];
  onClear: () => void;
  onDelete: () => void;
}) {
  const ids = courses.map((course) => course.id).join(",");
  return (
    <BulkActionBar
      countLabel={TEXT.selected(courses.length)}
      clearLabel={TEXT.clear}
      onClear={onClear}
    >
      <a href={`${API_V1_PATH}${COURSES_API.export}?ids=${ids}`} className={BULK_ACTION_CLASS}>
        <Icon name="download" className="size-4" />
        {TEXT.exportSelected}
      </a>
      <button type="button" onClick={onDelete} className={`${BULK_ACTION_CLASS} !bg-danger/30`}>
        <Icon name="trash" className="size-4" />
        {TEXT.deleteSelected}
      </button>
    </BulkActionBar>
  );
}

/** The table with its pagination, bulk bar and delete dialog. `data` comes from the server. */
export function CoursesBoard({ data, query }: { data: CoursePage; query: CourseListQuery }) {
  const action = useCourseAction();
  const { setFilters } = useCoursesFilters(query);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [deleting, setDeleting] = useState<CourseSummary[] | null>(null);
  const chosen = data.courses.filter((course) => selected.has(course.id));
  const clear = () => setSelected(new Set());
  const actions: CourseActions = {
    setStatus: (course, status) =>
      void action.run(() => apiPatch(COURSES_API.status(course.id), { status })),
    setVisible: (course, isVisible) =>
      void action.run(() => apiPatch(COURSES_API.status(course.id), { isVisible })),
    duplicate: (course) => void action.run(() => apiPost(COURSES_API.duplicate(course.id))),
    remove: (course) => setDeleting([course]),
  };
  return (
    <>
      {data.total ? (
        <>
          <DataTable
            columns={courseColumns(actions, (data.page - 1) * data.pageSize + 1, action.isPending)}
            rows={data.courses}
            rowId={(course) => course.id}
            selected={selected}
            onSelect={setSelected}
            labels={{ selectAll: TEXT.selectAll, select: (course) => TEXT.select(course.name) }}
          />
          <Pagination {...data} noun={TEXT.noun} onChange={setFilters} />
        </>
      ) : (
        <NoCourses query={query} />
      )}
      {chosen.length > 0 && (
        <SelectionBar courses={chosen} onClear={clear} onDelete={() => setDeleting(chosen)} />
      )}
      {deleting && (
        <DeleteCoursesDialog
          courses={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null);
            clear();
          }}
        />
      )}
    </>
  );
}
