import Link from "next/link";

export type StatusTab = { label: string; count?: number; href: string; isActive: boolean };

/** Pill links that switch a list between statuses. */
export function StatusTabs({ label, tabs }: { label: string; tabs: StatusTab[] }) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2.5">
      {tabs.map((tab) => (
        <Link
          key={tab.label}
          href={tab.href}
          scroll={false}
          aria-current={tab.isActive ? "page" : undefined}
          className={`flex min-h-11 items-center rounded-full px-3.5 text-xs font-medium sm:min-h-8 ${tab.isActive ? "bg-brand-500 text-white" : "bg-neutral-soft text-text"}`}
        >
          {tab.label}
          {tab.count !== undefined && ` (${tab.count})`}
        </Link>
      ))}
    </nav>
  );
}
