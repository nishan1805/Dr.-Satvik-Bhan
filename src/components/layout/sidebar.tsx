import Image from "next/image";
import Link from "next/link";
import { Icon } from "../icon";

export type NavItem = { href: string; label: string; icon: string; activeIcon?: string };
export type NavSection = { title: string; items: NavItem[] };

function SidebarLink({
  item,
  isActive,
  isCollapsed,
  onNavigate,
}: {
  item: NavItem;
  isActive: boolean;
  isCollapsed: boolean;
  onNavigate?: () => void;
}) {
  const icon = isActive ? (item.activeIcon ?? item.icon) : item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      aria-label={isCollapsed ? item.label : undefined}
      title={isCollapsed ? item.label : undefined}
      className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm ${isCollapsed ? "justify-center" : ""} ${isActive ? "bg-brand-soft font-semibold text-brand-500" : "font-medium text-muted hover:bg-hover"}`}
    >
      <Icon name={icon} className="size-5" />
      {!isCollapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
}

/** Brand and section links. Shared components hold no text, so all of it is passed in. */
export function Sidebar({
  brand,
  sections,
  label,
  currentPath,
  collapse,
  onNavigate,
}: {
  brand: { name: string; tagline: string };
  sections: NavSection[];
  label: string;
  currentPath: string;
  collapse?: { isCollapsed: boolean; label: string; onToggle: () => void };
  onNavigate?: () => void;
}) {
  const isCollapsed = collapse?.isCollapsed ?? false;
  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto bg-white px-4 py-5">
      <div className={`flex items-center gap-3 ${isCollapsed ? "flex-col" : ""}`}>
        <Image src="/assets/brand/logo.svg" alt="" width={36} height={36} />
        {!isCollapsed && (
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-ink">{brand.name}</p>
            <p className="text-xs font-medium text-subtle">{brand.tagline}</p>
          </div>
        )}
        {collapse && (
          <button
            type="button"
            onClick={collapse.onToggle}
            aria-label={collapse.label}
            aria-expanded={!isCollapsed}
            className="flex size-6 shrink-0 items-center justify-center rounded-[5px] border border-line-soft"
          >
            <Icon name="chevron-left" className={`size-3.5 ${isCollapsed ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>
      <nav aria-label={label} className="flex flex-col gap-4">
        {sections.map((section) => (
          <div key={section.title} className="flex flex-col gap-1">
            <p className={`text-xs text-subtle ${isCollapsed ? "sr-only" : ""}`}>{section.title}</p>
            {section.items.map((item) => (
              <SidebarLink
                key={item.href}
                item={item}
                isActive={currentPath === item.href || currentPath.startsWith(`${item.href}/`)}
                isCollapsed={isCollapsed}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        ))}
      </nav>
    </div>
  );
}
