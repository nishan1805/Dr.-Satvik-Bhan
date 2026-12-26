"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { IMAGE_UPLOAD } from "@/constants";
import { Icon } from "../icon";

type Labels = { drop: string; browse: string; remove: string; change: string };

/** A picked file as a data address the browser can show. */
export function useFilePreview(file: File | null): string | null {
  const [read, setRead] = useState<{ file: File; url: string } | null>(null);
  useEffect(() => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setRead({ file, url: String(reader.result) });
    reader.readAsDataURL(file);
    return () => reader.abort();
  }, [file]);
  return file && read?.file === file ? read.url : null;
}

function ImageActions({
  labels,
  onRemove,
  onChange,
}: {
  labels: Labels;
  onRemove: () => void;
  onChange: () => void;
}) {
  const actions = [
    { icon: "trash", label: labels.remove, run: onRemove },
    { icon: "edit", label: labels.change, run: onChange },
  ];
  return (
    <div className="absolute right-2 top-2 flex gap-2">
      {actions.map((action) => (
        <button
          key={action.icon}
          type="button"
          aria-label={action.label}
          onClick={action.run}
          className="flex size-11 items-center justify-center rounded-md bg-white text-text shadow-popover sm:size-8"
        >
          <Icon name={action.icon} />
        </button>
      ))}
    </div>
  );
}

/** One image: drop or browse; once chosen it shows with remove and change buttons. */
export function ImageUpload({
  label,
  hint,
  labels,
  file,
  url,
  error,
  onPick,
  onRemove,
}: {
  label: string;
  hint: string;
  labels: Labels;
  file: File | null;
  /** The image already saved, shown while no new file is picked. */
  url: string | null;
  error?: string;
  onPick: (file: File) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const preview = useFilePreview(file);
  const shown = file ? preview : url;
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    const [dropped] = event.dataTransfer.files;
    if (dropped) onPick(dropped);
  };
  return (
    <div className="flex flex-col gap-1.5" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      <span className="text-xs font-medium text-text">{label}</span>
      <input
        ref={input}
        id={id}
        type="file"
        accept={IMAGE_UPLOAD.types.join(",")}
        aria-describedby={error ? `${id}-message` : undefined}
        className="peer sr-only"
        onChange={(event) => {
          const [picked] = event.target.files ?? [];
          if (picked) onPick(picked);
          event.target.value = "";
        }}
      />
      {shown ? (
        <div className="relative overflow-hidden rounded-lg border border-line-soft bg-panel">
          <Image
            src={shown}
            alt={label}
            width={480}
            height={240}
            unoptimized={Boolean(file)}
            className="max-h-40 w-full object-contain"
          />
          <ImageActions
            labels={labels}
            onRemove={onRemove}
            onChange={() => input.current?.click()}
          />
        </div>
      ) : (
        <label
          htmlFor={id}
          className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed bg-panel p-4 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500 ${error ? "border-danger" : "border-field"}`}
        >
          <span className="flex flex-col">
            <span className="text-sm text-muted">
              {labels.drop} <span className="font-semibold text-brand-500">{labels.browse}</span>
            </span>
            <span className="text-[11px] text-subtle">{hint}</span>
          </span>
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line-soft bg-white">
            <Icon name="upload" />
          </span>
        </label>
      )}
      {error && (
        <p id={`${id}-message`} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
