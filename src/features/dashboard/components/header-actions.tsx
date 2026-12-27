"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, buttonClasses, DropdownMenu, Icon, MENU_ITEM_CLASS } from "@/components";
import { API_V1_PATH, LEADS_API, NEW_BATCH_PATH, NEW_COURSE_PATH } from "@/constants/paths";
import { BannerDrawer } from "@/features/banners/components/banner-drawer";
import { DASHBOARD_MESSAGES as TEXT } from "@/messages";
import { useDashboardRefresh } from "../hooks/use-dashboard";

function QuickActions() {
  const [isAddingBanner, setIsAddingBanner] = useState(false);
  const trigger = (
    <span className={buttonClasses("primary", "medium")}>
      {TEXT.quickAction}
      <Icon name="chevron-down" className="size-3" />
    </span>
  );
  return (
    <>
      <DropdownMenu label={TEXT.quickAction} trigger={trigger}>
        {(close) => (
          <>
            <Link role="menuitem" href={NEW_COURSE_PATH} className={MENU_ITEM_CLASS}>
              <Icon name="plus" className="size-4" />
              {TEXT.addCourse}
            </Link>
            <Link role="menuitem" href={NEW_BATCH_PATH} className={MENU_ITEM_CLASS}>
              <Icon name="nav-batches" className="size-4" />
              {TEXT.addBatch}
            </Link>
            <button
              type="button"
              role="menuitem"
              className={MENU_ITEM_CLASS}
              onClick={() => {
                close();
                setIsAddingBanner(true);
              }}
            >
              <Icon name="nav-banners" className="size-4" />
              {TEXT.addBanner}
            </button>
            <a
              role="menuitem"
              href={`${API_V1_PATH}${LEADS_API.export}`}
              download
              className={`${MENU_ITEM_CLASS} border-t border-line-soft`}
              onClick={close}
            >
              <Icon name="download" className="size-4" />
              {TEXT.exportLeads}
            </a>
          </>
        )}
      </DropdownMenu>
      {isAddingBanner && <BannerDrawer onClose={() => setIsAddingBanner(false)} />}
    </>
  );
}

/** "Last updated", Refresh and Quick action. */
export function HeaderActions({ loadedAt }: { loadedAt: number }) {
  const { minutes, isRefreshing, refresh } = useDashboardRefresh(loadedAt);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-xs text-subtle">{TEXT.updated(minutes)}</p>
      <Button
        variant="secondary"
        size="medium"
        disabled={isRefreshing}
        aria-busy={isRefreshing}
        onClick={refresh}
      >
        <Icon name="refresh" />
        {isRefreshing ? TEXT.refreshing : TEXT.refresh}
      </Button>
      <QuickActions />
    </div>
  );
}
