"use client";

import Link from "next/link";
import { DropdownMenu, EmptyState, Icon, MENU_ITEM_CLASS, Skeleton } from "@/components";
import { ATTENTION_MESSAGES as TEXT } from "@/messages";
import type { AttentionItem } from "@/modules/dashboard/dashboard.service";
import { useAttention } from "../hooks/use-dashboard";

function ItemText({ item }: { item: AttentionItem }) {
  return (
    <span className="flex min-w-0 flex-col py-1.5">
      <span className="text-[13px] font-medium text-text">{item.title}</span>
      <span className="text-xs text-subtle">{item.detail}</span>
    </span>
  );
}

/** The list as the dashboard shows it. */
export function AttentionList({ items }: { items: AttentionItem[] }) {
  if (!items.length) {
    return <EmptyState icon="check" title={TEXT.noneTitle} message={TEXT.none} />;
  }
  return (
    <ul className="flex flex-col gap-2 xl:max-h-72 xl:overflow-y-auto">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={item.href}
            className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-panel px-3 hover:bg-brand-50"
          >
            <ItemText item={item} />
            <Icon name="chevron-left" className="size-3 rotate-180 text-subtle" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The bell of the top bar: the same list, on every page. */
export function AttentionBell() {
  const { items, errorMessage, isLoading } = useAttention();
  const trigger = (
    <span className="relative flex size-11 items-center justify-center rounded-full border border-line-soft text-muted sm:size-9">
      <Icon name="bell" className="size-[18px]" />
      {items.length > 0 && (
        <span className="absolute -right-1 -top-1 flex size-[18px] items-center justify-center rounded-full bg-brand-500 text-[10px] font-semibold text-white">
          {items.length}
        </span>
      )}
    </span>
  );
  const header = (
    <p className="px-2.5 py-2 text-sm font-semibold text-text">
      {TEXT.title}
      {items.length > 0 && ` (${items.length})`}
    </p>
  );
  return (
    <DropdownMenu
      label={TEXT.open(items.length)}
      trigger={trigger}
      header={header}
      width="w-[320px]"
    >
      {(close) => (
        // A long list scrolls inside the menu, so no row is cut off on a short screen.
        <div className="max-h-[min(24rem,60dvh)] overflow-y-auto">
          {isLoading && (
            <div role="status" aria-label={TEXT.loading} className="flex flex-col gap-2 p-2">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          )}
          {!isLoading && !items.length && (
            <p className="px-2.5 pb-2 text-sm text-muted">{errorMessage ?? TEXT.noneTitle}</p>
          )}
          {items.map((item) => (
            <Link
              key={item.id}
              role="menuitem"
              href={item.href}
              className={MENU_ITEM_CLASS}
              onClick={close}
            >
              <ItemText item={item} />
            </Link>
          ))}
        </div>
      )}
    </DropdownMenu>
  );
}
