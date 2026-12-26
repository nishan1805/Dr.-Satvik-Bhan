import type { Metadata } from "next";
import { Suspense } from "react";
import { CardGridSkeleton, PageHeader } from "@/components";
import { galleryListQuerySchema, type GalleryListQuery } from "@/constants/schema-gallery";
import { galleryHref } from "@/features/gallery/gallery-url";
import { GalleryBoard, GalleryToolbar } from "@/features/gallery/components/photo-grid";
import { UploadPhotosButton } from "@/features/gallery/components/upload-dialog";
import { GALLERY_MESSAGES } from "@/messages";
import { listPhotos, type PhotoPage } from "@/modules/gallery/gallery.service";

export const metadata: Metadata = { title: GALLERY_MESSAGES.title };

/** Waits for the list, so the page can show a skeleton meanwhile. */
async function PhotoList({ query, data }: { query: GalleryListQuery; data: Promise<PhotoPage> }) {
  return <GalleryBoard data={await data} query={query} />;
}

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = galleryListQuerySchema.parse(await searchParams);
  // Not awaited here: the heading and search appear while the list is read.
  const data = listPhotos(query);
  return (
    <main className="flex flex-col gap-5 p-4 sm:p-8">
      <PageHeader
        title={GALLERY_MESSAGES.title}
        intro={GALLERY_MESSAGES.intro}
        action={<UploadPhotosButton />}
      />
      <div className="rounded-xl border border-line-soft bg-white shadow-sm">
        <GalleryToolbar query={query} />
        <Suspense
          key={galleryHref(query, { page: query.page })}
          fallback={<CardGridSkeleton label={GALLERY_MESSAGES.loading} />}
        >
          <PhotoList query={query} data={data} />
        </Suspense>
      </div>
    </main>
  );
}
