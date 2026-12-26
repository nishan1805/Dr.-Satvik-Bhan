"use client";

import Link from "next/link";
import { useState } from "react";
import {
  BULK_ACTION_CLASS,
  BulkActionBar,
  buttonClasses,
  DataTable,
  EmptyState,
  Icon,
  Pagination,
} from "@/components";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { BANNERS_API, BANNERS_PATH } from "@/constants/paths";
import type { Banner, BannerListQuery } from "@/constants/schema-banners";
import { apiPatch, apiPost } from "@/lib/api-client";
import { BANNERS_MESSAGES } from "@/messages";
import type { BannerPage } from "@/modules/banners/banners.service";
import { bannersHref } from "../banners-url";
import { useBannerAction, useBannersFilters } from "../hooks/use-banners";
import { DeleteBannersDialog, ReplaceDialog } from "./banner-dialogs";
import { BannerDrawer } from "./banner-drawer";
import { bannerColumns, type BannerActions } from "./banners-table";

function NoBanners({ query }: { query: BannerListQuery }) {
  // Page size is not a filter, so it does not count.
  const isFiltered = bannersHref(query, { pageSize: DEFAULT_PAGE_SIZE }) !== BANNERS_PATH;
  if (!isFiltered) return <EmptyState message={BANNERS_MESSAGES.noneYet} />;
  const reset = (
    <Link href={BANNERS_PATH} className={buttonClasses("secondary", "medium")}>
      {BANNERS_MESSAGES.resetFilters}
    </Link>
  );
  return <EmptyState message={BANNERS_MESSAGES.empty} action={reset} />;
}

/** The table with its pagination, bulk bar, drawer and dialogs. `data` comes from the server. */
export function BannersBoard({ data, query }: { data: BannerPage; query: BannerListQuery }) {
  const action = useBannerAction();
  const { setFilters } = useBannersFilters(query);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [editing, setEditing] = useState<Banner | null>(null);
  const [deleting, setDeleting] = useState<Banner[] | null>(null);
  const chosen = data.banners.filter((banner) => selected.has(banner.id));
  const clear = () => setSelected(new Set());
  const actions: BannerActions = {
    edit: setEditing,
    setActive: (banner, isActive) =>
      void action.attempt((replaceActive) =>
        apiPatch(BANNERS_API.status(banner.id), { isActive, replaceActive }),
      ),
    duplicate: (banner) => void action.run(() => apiPost(BANNERS_API.duplicate(banner.id))),
    remove: (banner) => setDeleting([banner]),
  };
  return (
    <>
      {data.total ? (
        <>
          <DataTable
            columns={bannerColumns(actions, (data.page - 1) * data.pageSize + 1, action.isPending)}
            rows={data.banners}
            rowId={(banner) => banner.id}
            selected={selected}
            onSelect={setSelected}
            labels={{
              selectAll: BANNERS_MESSAGES.selectAll,
              select: (banner) => BANNERS_MESSAGES.select(banner.name),
            }}
          />
          <Pagination {...data} noun={BANNERS_MESSAGES.noun} onChange={setFilters} />
        </>
      ) : (
        <NoBanners query={query} />
      )}
      {chosen.length > 0 && (
        <BulkActionBar
          countLabel={BANNERS_MESSAGES.selected(chosen.length)}
          clearLabel={BANNERS_MESSAGES.clear}
          onClear={clear}
        >
          <button
            type="button"
            onClick={() => setDeleting(chosen)}
            className={`${BULK_ACTION_CLASS} !bg-danger/30`}
          >
            <Icon name="trash" className="size-4" />
            {BANNERS_MESSAGES.deleteSelected}
          </button>
        </BulkActionBar>
      )}
      {editing && <BannerDrawer banner={editing} onClose={() => setEditing(null)} />}
      {action.replacing && (
        <ReplaceDialog
          message={action.replacing.message}
          isPending={action.isPending}
          onConfirm={action.confirmReplace}
          onClose={action.cancelReplace}
        />
      )}
      {deleting && (
        <DeleteBannersDialog
          banners={deleting}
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
