import Image from "next/image";
import {
  DropdownMenu,
  Icon,
  MENU_ITEM_CLASS,
  StatusBadge,
  Toggle,
  type BadgeTone,
  type Column,
} from "@/components";
import { BANNER_PLACEMENT_LABELS, BANNER_STATUS_LABELS, type BannerStatus } from "@/constants/enum";
import type { Banner } from "@/constants/schema-banners";
import { formatDay } from "@/lib/date";
import { BANNERS_MESSAGES } from "@/messages";

const { columns: HEAD } = BANNERS_MESSAGES;

const TONES: Record<BannerStatus, BadgeTone> = {
  ACTIVE: "success",
  SCHEDULED: "warning",
  INACTIVE: "neutral",
  DRAFT: "caution",
};

export type BannerActions = {
  edit: (banner: Banner) => void;
  setActive: (banner: Banner, isActive: boolean) => void;
  duplicate: (banner: Banner) => void;
  remove: (banner: Banner) => void;
};

/** Live or waiting to start; drafts and paused or ended banners are off. */
const isOn = (banner: Banner) => banner.status === "ACTIVE" || banner.status === "SCHEDULED";

function dates({ startsOn, endsOn }: Banner): string {
  return BANNERS_MESSAGES.dateRange(
    startsOn ? formatDay(startsOn) : BANNERS_MESSAGES.noStart,
    endsOn ? formatDay(endsOn) : BANNERS_MESSAGES.noEnd,
  );
}

/** Opens where the banner leads; without a redirect URL the item is off. */
function PreviewItem({ url, close }: { url: string | null; close: () => void }) {
  const content = (
    <>
      <Icon name="external-link" className="size-4" />
      {BANNERS_MESSAGES.preview}
    </>
  );
  if (url) {
    return (
      <a
        role="menuitem"
        href={url}
        target="_blank"
        rel="noreferrer"
        className={MENU_ITEM_CLASS}
        onClick={close}
      >
        {content}
      </a>
    );
  }
  // `aria-disabled` rather than `disabled`, so the arrow keys can still pass over it.
  return (
    <button
      type="button"
      role="menuitem"
      aria-disabled
      title={BANNERS_MESSAGES.previewNeedsUrl}
      className={`${MENU_ITEM_CLASS} !cursor-not-allowed text-subtle opacity-50`}
    >
      {content}
    </button>
  );
}

function MenuButton({
  icon,
  label,
  run,
  close,
}: {
  icon: string;
  label: string;
  run: () => void;
  close: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      className={`${MENU_ITEM_CLASS} ${icon === "trash" ? "border-t border-line-soft text-danger" : ""}`}
      onClick={() => {
        close();
        run();
      }}
    >
      <Icon name={icon} className="size-4" />
      {label}
    </button>
  );
}

function RowMenu({ banner, actions }: { banner: Banner; actions: BannerActions }) {
  const [isLive, turn] = [isOn(banner), actions.setActive];
  const items = [
    {
      icon: isLive ? "pause" : "play",
      label: isLive ? BANNERS_MESSAGES.pause : BANNERS_MESSAGES.turnOn,
      run: () => turn(banner, !isLive),
    },
    { icon: "copy", label: BANNERS_MESSAGES.duplicate, run: () => actions.duplicate(banner) },
    { icon: "trash", label: BANNERS_MESSAGES.delete, run: () => actions.remove(banner) },
  ];
  return (
    <DropdownMenu
      label={BANNERS_MESSAGES.actionsFor(banner.name)}
      trigger={
        <span className="flex size-11 items-center justify-center text-subtle sm:size-8">
          <Icon name="more" />
        </span>
      }
    >
      {(close) => (
        <>
          <MenuButton
            icon="edit"
            label={BANNERS_MESSAGES.edit}
            close={close}
            run={() => actions.edit(banner)}
          />
          <PreviewItem url={banner.previewUrl} close={close} />
          {items.map((item) => (
            <MenuButton key={item.icon} {...item} close={close} />
          ))}
        </>
      )}
    </DropdownMenu>
  );
}

function Preview({ banner }: { banner: Banner }) {
  const source = banner.desktopUrl ?? banner.mobileUrl;
  if (!source) {
    return <span className="block h-[42px] w-[76px] rounded-md bg-neutral-soft" />;
  }
  return (
    <Image
      src={source}
      alt=""
      width={76}
      height={42}
      className="h-[42px] w-[76px] rounded-md border border-line-soft object-cover"
    />
  );
}

function NameCell({ banner, actions }: { banner: Banner; actions: BannerActions }) {
  return (
    <button
      type="button"
      onClick={() => actions.edit(banner)}
      className="flex min-h-11 max-w-[260px] flex-col justify-center whitespace-normal text-left max-lg:w-56"
    >
      <span className="font-semibold text-ink">{banner.name}</span>
      {banner.redirectUrl && (
        <span className="break-all text-xs text-subtle">
          {BANNERS_MESSAGES.redirectsTo(banner.redirectUrl)}
        </span>
      )}
    </button>
  );
}

function Status({ status }: { status: BannerStatus }) {
  return <StatusBadge tone={TONES[status]} label={BANNER_STATUS_LABELS[status]} />;
}

/** What each column of the banners table shows. */
export function bannerColumns(
  actions: BannerActions,
  firstNumber: number,
  isChanging: boolean,
): Column<Banner>[] {
  const toggle = (banner: Banner) => (
    <Toggle
      label={BANNERS_MESSAGES.switchFor(banner.name)}
      isOn={isOn(banner)}
      disabled={isChanging}
      onChange={(next) => actions.setActive(banner, next)}
    />
  );
  return [
    { key: "serial", header: HEAD.serial, cell: (_banner, index) => firstNumber + index },
    { key: "preview", header: HEAD.preview, cell: (row) => <Preview banner={row} /> },
    {
      key: "name",
      header: HEAD.banner,
      cell: (row) => <NameCell banner={row} actions={actions} />,
    },
    {
      key: "placement",
      header: HEAD.placement,
      cell: (row) => BANNER_PLACEMENT_LABELS[row.placement],
    },
    { key: "dates", header: HEAD.dates, cell: dates },
    { key: "status", header: HEAD.status, cell: (row) => <Status status={row.status} /> },
    { key: "on", header: HEAD.on, cell: toggle },
    {
      key: "actions",
      header: HEAD.actions,
      isHeaderHidden: true,
      cell: (row) => <RowMenu banner={row} actions={actions} />,
    },
  ];
}
