"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  Button,
  buttonClasses,
  EmptyState,
  Icon,
  Pagination,
  SearchInput,
  Toggle,
} from "@/components";
import { GALLERY_API, GALLERY_PATH } from "@/constants/paths";
import type { GalleryListQuery, GalleryPhoto } from "@/constants/schema-gallery";
import { apiPatch } from "@/lib/api-client";
import { useApiAction } from "@/lib/use-list";
import { GALLERY_MESSAGES } from "@/messages";
import type { PhotoPage } from "@/modules/gallery/gallery.service";
import { useGalleryFilters } from "../hooks/use-gallery";
import { DeletePhotoDialog, EditPhotoDialog } from "./photo-dialogs";

/** The search box above the photos. */
export function GalleryToolbar({ query }: { query: GalleryListQuery }) {
  const { setFilters, isPending } = useGalleryFilters(query);
  return (
    <div aria-busy={isPending} className="p-4 sm:p-5">
      <SearchInput
        value={query.q}
        placeholder={GALLERY_MESSAGES.searchPlaceholder}
        onSearch={(q) => setFilters({ q })}
      />
    </div>
  );
}

function PhotoCard({
  photo,
  isChanging,
  onEdit,
  onDelete,
  onToggle,
}: {
  photo: GalleryPhoto;
  isChanging: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: (isVisible: boolean) => void;
}) {
  return (
    <li className="overflow-hidden rounded-xl border border-line-soft bg-white">
      <div className="relative aspect-[4/3] bg-neutral-soft">
        <Image
          src={photo.url}
          alt={photo.altText}
          fill
          sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
          className={`object-cover ${photo.isVisible ? "" : "opacity-60"}`}
        />
      </div>
      <div className="flex flex-col gap-2 p-3">
        <h3 className="truncate text-sm font-semibold text-text">{photo.title}</h3>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="medium" onClick={onEdit}>
            {GALLERY_MESSAGES.edit}
          </Button>
          <Button
            variant="secondary"
            size="medium"
            aria-label={GALLERY_MESSAGES.remove(photo.title)}
            onClick={onDelete}
          >
            <Icon name="trash" className="size-4" />
          </Button>
          <span className="ml-auto text-xs text-muted">
            {photo.isVisible ? GALLERY_MESSAGES.active : GALLERY_MESSAGES.hidden}
          </span>
          <Toggle
            label={GALLERY_MESSAGES.visibleSwitch(photo.title)}
            isOn={photo.isVisible}
            disabled={isChanging}
            onChange={onToggle}
          />
        </div>
      </div>
    </li>
  );
}

function NoPhotos({ query }: { query: GalleryListQuery }) {
  if (!query.q) {
    return (
      <EmptyState
        icon="nav-gallery"
        title={GALLERY_MESSAGES.noneTitle}
        message={GALLERY_MESSAGES.noneYet}
      />
    );
  }
  const reset = (
    <Link href={GALLERY_PATH} className={buttonClasses("secondary", "medium")}>
      {GALLERY_MESSAGES.resetFilters}
    </Link>
  );
  return <EmptyState message={GALLERY_MESSAGES.empty} action={reset} />;
}

/** The photo cards with their pagination and dialogs. `data` comes from the server. */
export function GalleryBoard({ data, query }: { data: PhotoPage; query: GalleryListQuery }) {
  const action = useApiAction();
  const { setFilters } = useGalleryFilters(query);
  const [editing, setEditing] = useState<GalleryPhoto | null>(null);
  const [deleting, setDeleting] = useState<GalleryPhoto | null>(null);
  const toggle = (photo: GalleryPhoto, isVisible: boolean) =>
    void action.run(() => apiPatch(GALLERY_API.photo(photo.id), { isVisible }));
  return (
    <div className="border-t border-line-soft">
      {data.total ? (
        <>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4 p-4 sm:p-5">
            {data.photos.map((photo) => (
              <PhotoCard
                key={photo.id}
                photo={photo}
                isChanging={action.isPending}
                onEdit={() => setEditing(photo)}
                onDelete={() => setDeleting(photo)}
                onToggle={(isVisible) => toggle(photo, isVisible)}
              />
            ))}
          </ul>
          <Pagination {...data} noun={GALLERY_MESSAGES.noun} onChange={setFilters} />
        </>
      ) : (
        <NoPhotos query={query} />
      )}
      {editing && <EditPhotoDialog photo={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <DeletePhotoDialog
          photo={deleting}
          onDeleted={() => setDeleting(null)}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
