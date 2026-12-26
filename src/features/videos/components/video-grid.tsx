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
import { VIDEOS_API, VIDEOS_PATH } from "@/constants/paths";
import type { Video, VideoListQuery } from "@/constants/schema-videos";
import { apiPatch } from "@/lib/api-client";
import { formatDay, toLocalDate } from "@/lib/date";
import { VIDEOS_MESSAGES } from "@/messages";
import type { VideoPage } from "@/modules/videos/videos.service";
import { useVideoAction, useVideosFilters } from "../hooks/use-videos";
import { DeleteVideoDialog, VideoModal } from "./video-form";

/** Heading of the library with its search box. */
export function VideosToolbar({ query }: { query: VideoListQuery }) {
  const { setFilters, isPending } = useVideosFilters(query);
  return (
    <div
      aria-busy={isPending}
      className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"
    >
      <h2 className="text-base font-semibold text-text">{VIDEOS_MESSAGES.library}</h2>
      <SearchInput
        value={query.q}
        placeholder={VIDEOS_MESSAGES.searchPlaceholder}
        onSearch={(q) => setFilters({ q })}
      />
    </div>
  );
}

function Thumbnail({ video }: { video: Video }) {
  return (
    <div className="relative aspect-video bg-neutral-soft">
      <Image
        src={video.thumbnailUrl}
        alt=""
        fill
        sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
        className={`object-cover ${video.isVisible ? "" : "opacity-60"}`}
      />
      {video.details?.duration && (
        <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-medium text-white">
          {video.details.duration}
        </span>
      )}
    </div>
  );
}

function VideoCard({
  video,
  isChanging,
  onEdit,
  onDelete,
  onToggle,
}: {
  video: Video;
  isChanging: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: (isVisible: boolean) => void;
}) {
  const channel = video.details?.channel ?? VIDEOS_MESSAGES.unavailable;
  const added = VIDEOS_MESSAGES.added(formatDay(toLocalDate(new Date(video.addedAt))));
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-line-soft bg-white">
      <Thumbnail video={video} />
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="line-clamp-2 text-sm font-semibold text-text">{video.title}</h3>
        <p className="text-xs text-subtle">
          {channel} · {added}
        </p>
        <div className="mt-auto flex items-center gap-2 pt-1">
          <Button variant="secondary" size="medium" onClick={onEdit}>
            {VIDEOS_MESSAGES.edit}
          </Button>
          <Button
            variant="secondary"
            size="medium"
            aria-label={VIDEOS_MESSAGES.remove(video.title)}
            onClick={onDelete}
          >
            <Icon name="trash" className="size-4" />
          </Button>
          <span className="ml-auto text-xs text-muted">
            {video.isVisible ? VIDEOS_MESSAGES.active : VIDEOS_MESSAGES.hidden}
          </span>
          <Toggle
            label={VIDEOS_MESSAGES.visibleSwitch(video.title)}
            isOn={video.isVisible}
            disabled={isChanging}
            onChange={onToggle}
          />
        </div>
      </div>
    </li>
  );
}

function NoVideos({ query }: { query: VideoListQuery }) {
  if (!query.q) {
    return (
      <EmptyState
        icon="nav-videos"
        title={VIDEOS_MESSAGES.noneTitle}
        message={VIDEOS_MESSAGES.noneYet}
      />
    );
  }
  const reset = (
    <Link href={VIDEOS_PATH} className={buttonClasses("secondary", "medium")}>
      {VIDEOS_MESSAGES.resetFilters}
    </Link>
  );
  return <EmptyState message={VIDEOS_MESSAGES.empty} action={reset} />;
}

/** The cards with their pagination and dialogs. `data` comes from the server. */
export function VideosBoard({ data, query }: { data: VideoPage; query: VideoListQuery }) {
  const action = useVideoAction();
  const { setFilters } = useVideosFilters(query);
  const [editing, setEditing] = useState<Video | null>(null);
  const [deleting, setDeleting] = useState<Video | null>(null);
  const toggle = (video: Video, isVisible: boolean) =>
    void action.run(() => apiPatch(VIDEOS_API.video(video.id), { isVisible }));
  return (
    <div className="border-t border-line-soft">
      {data.total ? (
        <>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4 p-4 sm:p-5">
            {data.videos.map((video) => (
              <VideoCard
                key={video.id}
                video={video}
                isChanging={action.isPending}
                onEdit={() => setEditing(video)}
                onDelete={() => setDeleting(video)}
                onToggle={(isVisible) => toggle(video, isVisible)}
              />
            ))}
          </ul>
          <Pagination {...data} noun={VIDEOS_MESSAGES.noun} onChange={setFilters} />
        </>
      ) : (
        <NoVideos query={query} />
      )}
      {editing && <VideoModal video={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <DeleteVideoDialog
          video={deleting}
          onDeleted={() => setDeleting(null)}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
