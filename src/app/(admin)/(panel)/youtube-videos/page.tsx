import type { Metadata } from "next";
import { Suspense } from "react";
import { CardGridSkeleton, PageHeader } from "@/components";
import { videoListQuerySchema, type VideoListQuery } from "@/constants/schema-videos";
import { AddVideoButton } from "@/features/videos/components/video-form";
import { VideosBoard, VideosToolbar } from "@/features/videos/components/video-grid";
import { videosHref } from "@/features/videos/videos-url";
import { VIDEOS_MESSAGES } from "@/messages";
import { listVideos, type VideoPage } from "@/modules/videos/videos.service";

export const metadata: Metadata = { title: VIDEOS_MESSAGES.title };

/** Waits for the list, so the page can show a skeleton meanwhile. */
async function VideosList({ query, data }: { query: VideoListQuery; data: Promise<VideoPage> }) {
  return <VideosBoard data={await data} query={query} />;
}

export default async function VideosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = videoListQuerySchema.parse(await searchParams);
  // Not awaited here: the heading and search appear while the list is read.
  const data = listVideos(query);
  return (
    <main className="flex flex-col gap-5 p-4 sm:p-8">
      <PageHeader
        title={VIDEOS_MESSAGES.title}
        intro={VIDEOS_MESSAGES.intro}
        action={<AddVideoButton />}
      />
      <div className="rounded-xl border border-line-soft bg-white shadow-sm">
        <VideosToolbar query={query} />
        <Suspense
          key={videosHref(query, { page: query.page })}
          fallback={<CardGridSkeleton label={VIDEOS_MESSAGES.loading} />}
        >
          <VideosList query={query} data={data} />
        </Suspense>
      </div>
    </main>
  );
}
