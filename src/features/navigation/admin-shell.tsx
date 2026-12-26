"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { type NavSection, Drawer, Icon, Sidebar, ToastProvider, Topbar } from "@/components";
import {
  BANNERS_PATH,
  BATCHES_PATH,
  COURSES_PATH,
  DASHBOARD_PATH,
  GALLERY_PATH,
  LEADS_PATH,
  VIDEOS_PATH,
} from "@/constants/paths";
import { NAV_MESSAGES, BRAND_MESSAGES } from "@/messages";

/** The sidebar of the admin panel. */
const NAV_SECTIONS: NavSection[] = [
  {
    title: NAV_MESSAGES.main,
    items: [
      { href: DASHBOARD_PATH, label: NAV_MESSAGES.dashboard, icon: "nav-dashboard" },
      {
        href: LEADS_PATH,
        label: NAV_MESSAGES.leads,
        icon: "nav-leads",
        activeIcon: "nav-leads-active",
      },
    ],
  },
  {
    title: NAV_MESSAGES.content,
    items: [
      {
        href: COURSES_PATH,
        label: NAV_MESSAGES.courses,
        icon: "nav-courses",
        activeIcon: "nav-courses-active",
      },
      { href: BATCHES_PATH, label: NAV_MESSAGES.batches, icon: "nav-batches" },
      { href: BANNERS_PATH, label: NAV_MESSAGES.banners, icon: "nav-banners" },
      { href: VIDEOS_PATH, label: NAV_MESSAGES.videos, icon: "nav-videos" },
      { href: GALLERY_PATH, label: NAV_MESSAGES.gallery, icon: "nav-gallery" },
    ],
  },
];

/** Sidebar, top bar and page area. On small screens the sidebar opens from a menu button. */
export function AdminShell({ account, children }: { account: ReactNode; children: ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const path = usePathname();
  const sidebar = { brand: BRAND_MESSAGES, sections: NAV_SECTIONS, label: NAV_MESSAGES.label };
  const collapse = {
    isCollapsed,
    label: isCollapsed ? NAV_MESSAGES.expand : NAV_MESSAGES.collapse,
    onToggle: () => setIsCollapsed((value) => !value),
  };
  const menuButton = (
    <button
      type="button"
      aria-label={NAV_MESSAGES.open}
      onClick={() => setIsMenuOpen(true)}
      className="flex size-11 items-center justify-center rounded-md text-muted lg:hidden"
    >
      <Icon name="menu" className="size-5" />
    </button>
  );
  return (
    <ToastProvider>
      <div className="flex min-h-dvh">
        <aside
          className={`sticky top-0 hidden h-dvh shrink-0 border-r border-line-soft lg:block ${isCollapsed ? "w-[76px]" : "w-[260px]"}`}
        >
          <Sidebar {...sidebar} currentPath={path} collapse={collapse} />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar leading={menuButton}>{account}</Topbar>
          {children}
        </div>
      </div>
      {isMenuOpen && (
        <Drawer label={NAV_MESSAGES.label} side="left" onClose={() => setIsMenuOpen(false)}>
          <Sidebar {...sidebar} currentPath={path} onNavigate={() => setIsMenuOpen(false)} />
        </Drawer>
      )}
    </ToastProvider>
  );
}
