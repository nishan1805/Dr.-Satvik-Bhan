"use client";

import { useState } from "react";
import { Button, Checkbox, ConfirmDialog, Icon } from "@/components";
import type { CourseItemKind } from "@/constants/enum";
import { COURSES_API } from "@/constants/paths";
import { apiDelete, apiPut } from "@/lib/api-client";
import { COURSE_FORM_MESSAGES, COURSE_ITEM_MESSAGES as TEXT } from "@/messages";
import { useCourseAction } from "../hooks/use-courses";
import { ItemDialog, type ItemValues } from "./item-dialog";
import { Card } from "./wizard-shell";

export type Item = {
  id: string;
  title: string;
  detail?: string | null;
  values: ItemValues;
  /** Only shared items (features, FAQs) have these three. */
  isLinked?: boolean;
  isReusable?: boolean;
  courseCount?: number;
};

function RowButton({ icon, label, run }: { icon: string; label: string; run: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={run}
      className={`flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-hover sm:size-9 ${icon === "trash" ? "text-danger" : "text-subtle"}`}
    >
      <Icon name={icon} className="size-4" />
    </button>
  );
}

function ItemRow({
  item,
  isBusy,
  onToggle,
  onEdit,
  onDelete,
}: {
  item: Item;
  isBusy: boolean;
  onToggle: (isLinked: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li
      aria-busy={isBusy}
      className="flex items-center gap-1 rounded-lg border border-line-soft py-1 pl-1 pr-1"
    >
      {item.isLinked !== undefined && (
        <Checkbox label={TEXT.includeFor(item.title)} checked={item.isLinked} onChange={onToggle} />
      )}
      <div className={`flex min-w-0 flex-1 flex-col ${item.isLinked === undefined ? "pl-2" : ""}`}>
        <span className="break-words text-sm font-medium text-text">{item.title}</span>
        {item.detail && <span className="break-words text-xs text-subtle">{item.detail}</span>}
      </div>
      <RowButton icon="edit" label={TEXT.editFor(item.title)} run={onEdit} />
      <RowButton icon="trash" label={TEXT.deleteFor(item.title)} run={onDelete} />
    </li>
  );
}

function DeleteItemDialog({
  courseId,
  kind,
  item,
  onClose,
}: {
  courseId: string;
  kind: CourseItemKind;
  item: Item;
  onClose: () => void;
}) {
  const action = useCourseAction({ inForm: true });
  const remove = async () => {
    const result = await action.run(() => apiDelete(COURSES_API.item(courseId, kind, item.id), {}));
    if (result.ok) onClose();
  };
  return (
    <ConfirmDialog
      tone="danger"
      title={TEXT.deleteTitle(TEXT[kind].noun)}
      description={
        item.isLinked === undefined
          ? TEXT.deleteOne(item.title)
          : TEXT.deleteShared(item.title, item.courseCount ?? 0)
      }
      error={action.errorMessage}
      labels={{ confirm: TEXT.confirmDelete, pending: TEXT.deleting, cancel: TEXT.cancel }}
      isPending={action.isPending}
      onConfirm={remove}
      onClose={onClose}
    />
  );
}

/** One list inside a course with add, edit and delete; shared items can also be ticked. */
export function ItemSection({
  courseId,
  kind,
  items,
}: {
  courseId: string;
  kind: CourseItemKind;
  items: Item[];
}) {
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [deleting, setDeleting] = useState<Item | null>(null);
  const action = useCourseAction();
  const toggle = (item: Item, isLinked: boolean) => {
    // One that only this course has and is not reusable would be lost, so it asks to delete.
    const isLastUse = !item.isReusable && (item.courseCount ?? 0) <= 1;
    if (!isLinked && isLastUse) return setDeleting(item);
    void action.run(() => apiPut(COURSES_API.item(courseId, kind, item.id), { isLinked }));
  };
  const add = (
    <Button variant="secondary" size="medium" onClick={() => setEditing("new")}>
      <Icon name="plus" className="size-4" />
      {TEXT[kind].add}
    </Button>
  );
  return (
    <Card title={TEXT[kind].title} hint={COURSE_FORM_MESSAGES.savedRightAway} action={add}>
      {items.length ? (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              isBusy={action.isPending}
              onToggle={(isLinked) => toggle(item, isLinked)}
              onEdit={() => setEditing(item)}
              onDelete={() => setDeleting(item)}
            />
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed border-field p-4 text-center text-sm text-subtle">
          {TEXT[kind].empty}
        </p>
      )}
      {editing && (
        <ItemDialog
          courseId={courseId}
          kind={kind}
          item={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <DeleteItemDialog
          courseId={courseId}
          kind={kind}
          item={deleting}
          onClose={() => setDeleting(null)}
        />
      )}
    </Card>
  );
}
