"use client";

import { useState, type FormEvent } from "react";
import { Button, Modal, ModalFooter, Textarea, TextInput } from "@/components";
import { COURSE_LIMITS } from "@/constants";
import type { CourseItemKind } from "@/constants/enum";
import { COURSES_API } from "@/constants/paths";
import { ITEM_SCHEMAS } from "@/constants/schema-courses";
import { apiPatch, apiPost } from "@/lib/api-client";
import { COURSE_ITEM_MESSAGES as TEXT } from "@/messages";
import { useCourseAction } from "../hooks/use-courses";

export type ItemValues = Record<string, string | boolean>;

type Field = {
  name: string;
  label: string;
  type: "text" | "long" | "check";
  max?: number;
  required?: boolean;
  hint?: string;
};

const { fields: LABEL } = TEXT;

const FIELDS: Record<CourseItemKind, Field[]> = {
  modules: [
    { name: "title", label: LABEL.moduleTitle, type: "text", required: true },
    { name: "topics", label: LABEL.topics, type: "long", max: COURSE_LIMITS.topics },
    { name: "lectureCount", label: LABEL.lectureCount, type: "text" },
    { name: "estimatedDuration", label: LABEL.estimatedDuration, type: "text" },
  ],
  lectures: [
    { name: "title", label: LABEL.lectureTitle, type: "text", required: true },
    { name: "videoUrl", label: LABEL.videoUrl, type: "text", required: true },
    { name: "duration", label: LABEL.lectureDuration, type: "text" },
    { name: "topicTag", label: LABEL.topicTag, type: "text" },
  ],
  features: [
    { name: "title", label: LABEL.featureTitle, type: "text", required: true },
    { name: "shortNote", label: LABEL.shortNote, type: "text" },
    { name: "isReusable", label: LABEL.reusableFeature, type: "check" },
  ],
  faqs: [
    { name: "question", label: LABEL.question, type: "text", required: true },
    {
      name: "answer",
      label: LABEL.answer,
      type: "long",
      max: COURSE_LIMITS.answer,
      required: true,
    },
    { name: "isReusable", label: LABEL.reusableFaq, type: "check" },
  ],
};

const emptyValues = (kind: CourseItemKind): ItemValues =>
  Object.fromEntries(FIELDS[kind].map((f) => [f.name, f.type === "check" ? false : ""]));

function FieldInput({
  field,
  value,
  error,
  onChange,
}: {
  field: Field;
  value: string | boolean;
  error?: string;
  onChange: (value: string | boolean) => void;
}) {
  if (field.type === "check") {
    return (
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-text">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
          className="size-4 accent-brand-500"
        />
        {field.label}
      </label>
    );
  }
  const text = String(value);
  if (field.type === "long") {
    return (
      <Textarea
        label={field.label}
        value={text}
        length={text.length}
        maxLength={field.max ?? COURSE_LIMITS.answer}
        error={error}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }
  return (
    <TextInput
      compact
      label={field.label}
      required={field.required}
      value={text}
      error={error}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

/** Checks the values against the kind's schema; returns the first message of each field. */
function findErrors(kind: CourseItemKind, values: ItemValues): Record<string, string> {
  const result = ITEM_SCHEMAS[kind].safeParse(values);
  if (result.success) return {};
  return Object.fromEntries(
    result.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
  );
}

/** Adds an item, or edits it when `item` is given. */
export function ItemDialog({
  courseId,
  kind,
  item,
  onClose,
}: {
  courseId: string;
  kind: CourseItemKind;
  item?: { id: string; values: ItemValues };
  onClose: () => void;
}) {
  const [values, setValues] = useState(() => item?.values ?? emptyValues(kind));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const action = useCourseAction({ inForm: true });
  const save = async (event: FormEvent) => {
    event.preventDefault();
    const found = findErrors(kind, values);
    setErrors(found);
    if (Object.keys(found).length) return;
    const result = await action.run(() =>
      item
        ? apiPatch(COURSES_API.item(courseId, kind, item.id), values)
        : apiPost(COURSES_API.items(courseId, kind), values),
    );
    if (result.ok) return onClose();
    setErrors(result.error.fields ?? {});
  };
  return (
    <Modal title={item ? TEXT[kind].edit : TEXT[kind].add} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <div className="flex flex-col gap-3 px-6 py-5">
          {FIELDS[kind].map((field) => (
            <FieldInput
              key={field.name}
              field={field}
              value={values[field.name]}
              error={errors[field.name]}
              onChange={(value) => setValues((now) => ({ ...now, [field.name]: value }))}
            />
          ))}
          {action.errorMessage && (
            <p role="alert" className="text-sm text-danger">
              {action.errorMessage}
            </p>
          )}
        </div>
        <ModalFooter>
          <Button variant="secondary" size="medium" onClick={onClose}>
            {TEXT.cancel}
          </Button>
          <Button type="submit" size="medium" disabled={action.isPending}>
            {action.isPending ? TEXT.saving : TEXT.save}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
