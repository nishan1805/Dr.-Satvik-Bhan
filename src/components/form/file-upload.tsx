"use client";

import { useId, type DragEvent } from "react";
import { Icon } from "../icon";

/** Drop several files or browse for them. */
export function FileUpload({
  labels,
  accept,
  onFiles,
}: {
  labels: { drop: string; browse: string; hint: string };
  accept: string;
  onFiles: (files: File[]) => void;
}) {
  const id = useId();
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    onFiles([...event.dataTransfer.files]);
  };
  return (
    <div onDragOver={(event) => event.preventDefault()} onDrop={onDrop}>
      <input
        id={id}
        type="file"
        multiple
        accept={accept}
        className="peer sr-only"
        onChange={(event) => {
          onFiles([...(event.target.files ?? [])]);
          // Lets the same file be picked again after it was removed.
          event.target.value = "";
        }}
      />
      <label
        htmlFor={id}
        className="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-dashed border-field bg-panel px-4 py-6 text-center peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500"
      >
        <span className="flex size-11 items-center justify-center rounded-full border border-line-soft bg-white">
          <Icon name="upload" />
        </span>
        <span className="text-sm text-muted">
          {labels.drop} <span className="font-semibold text-brand-500">{labels.browse}</span>
        </span>
        <span className="text-[11px] text-subtle">{labels.hint}</span>
      </label>
    </div>
  );
}
