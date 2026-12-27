import { Icon } from "../icon";

/** "Parent > current page". The parent is a button, so a form can ask before leaving. */
export function Breadcrumb({
  label,
  parent,
  current,
  onParent,
}: {
  label: string;
  parent: string;
  current: string;
  onParent: () => void;
}) {
  return (
    <nav aria-label={label} className="flex items-center gap-2 text-xs">
      <button
        type="button"
        className="min-h-11 text-subtle hover:text-text sm:min-h-8"
        onClick={onParent}
      >
        {parent}
      </button>
      <Icon name="chevron-left" className="size-3 rotate-180 text-subtle" />
      <span aria-current="page" className="truncate font-medium text-text">
        {current}
      </span>
    </nav>
  );
}
