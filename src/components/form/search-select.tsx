"use client";

import { useId, useCallback } from "react";
import { PopoverPanel, usePopover } from "@/components/overlay/popover";
import { SEARCH_MAX_LENGTH } from "@/constants";
import { UI_MESSAGES } from "@/messages";
import { Skeleton } from "../feedback/skeleton";
import { Icon } from "../icon";
import { OptionList, useListNavigation, type SelectOption } from "./option-list";
import { PickerTrigger, type PickerVariant } from "./picker-trigger";

type SearchSelectPanelProps = {
  /** An option with an empty value means "no choice", such as "All courses". */
  options: SelectOption[];
  selected: string;
  /** How many match on the server, which can be more than are listed. */
  total: number;
  search: string;
  searchPlaceholder: string;
  isLoading: boolean;
  error?: string;
  onSearch: (text: string) => void;
  onSelect: (option: SelectOption) => void;
};

function statusText({ options, total, isLoading, error, search }: SearchSelectPanelProps) {
  const listed = options.filter((option) => option.value).length;
  if (error) return error;
  if (isLoading) return "";
  if (!listed) return search ? UI_MESSAGES.noMatches : UI_MESSAGES.noOptions;
  return total > listed ? UI_MESSAGES.moreOptions(listed, total) : "";
}

/** Search box above the matching options. */
function SearchSelectPanel(props: SearchSelectPanelProps) {
  const { options, selected, search, isLoading, onSearch, onSelect } = props;
  const listId = useId();
  const pick = (index: number) => onSelect(options[index]);
  const nav = useListNavigation(options.length, pick, { isSearch: true });
  // Only the first load has nothing to show; later searches keep the old list meanwhile.
  const isEmptyLoad = isLoading && !options.some((option) => option.value);
  return (
    <div className="flex flex-col gap-1">
      <label className="flex h-11 items-center gap-2 rounded-lg border border-line-soft px-2.5 focus-within:border-brand-500 sm:h-9">
        <Icon name="search" className="size-4 text-subtle" />
        <input
          data-autofocus
          role="combobox"
          aria-expanded
          aria-busy={isLoading}
          aria-controls={listId}
          aria-activedescendant={`${listId}-${nav.active}`}
          aria-label={props.searchPlaceholder}
          value={search}
          maxLength={SEARCH_MAX_LENGTH}
          placeholder={props.searchPlaceholder}
          onKeyDown={nav.onKeyDown}
          onChange={(event) => {
            nav.setActive(0);
            onSearch(event.target.value);
          }}
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none sm:text-[13px]"
        />
      </label>
      <OptionList
        id={listId}
        tabIndex={-1}
        options={options}
        selected={selected}
        active={nav.active}
        onActive={nav.setActive}
        onPick={pick}
      />
      {isEmptyLoad && (
        <div aria-label={UI_MESSAGES.searching} className="flex flex-col gap-2 p-2.5">
          {["w-3/4", "w-1/2", "w-2/3"].map((width) => (
            <Skeleton key={width} className={`h-4 ${width}`} />
          ))}
        </div>
      )}
      <p aria-live="polite" className="px-2.5 pb-1 text-[11px] text-subtle empty:hidden">
        {statusText(props)}
      </p>
    </div>
  );
}

/** Dropdown with a search box, for options that come from the API (code-rules 9.3). */
export function SearchSelect({
  label,
  variant,
  valueLabel,
  isOpen,
  onOpenChange,
  error: fieldError,
  loadError,
  ...panel
}: Omit<SearchSelectPanelProps, "error"> & {
  label: string;
  variant: PickerVariant;
  valueLabel: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** What is wrong with the chosen value. */
  error?: string;
  /** Why the options could not be loaded. */
  loadError?: string;
}) {
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  const { rootRef, triggerRef, panelRef, onBlur } = usePopover(isOpen, close);
  const id = useId();
  return (
    <div ref={rootRef} onBlur={onBlur} className={variant === "field" ? "w-full" : ""}>
      <PickerTrigger
        ref={triggerRef}
        id={id}
        label={label}
        valueLabel={valueLabel}
        variant={variant}
        isOpen={isOpen}
        error={fieldError}
        aria-haspopup="listbox"
        onClick={() => onOpenChange(!isOpen)}
      />
      {isOpen && (
        <PopoverPanel ref={panelRef} className="w-[264px]">
          <SearchSelectPanel
            {...panel}
            error={loadError}
            onSelect={(option) => {
              panel.onSelect(option);
              close();
              triggerRef.current?.focus();
            }}
          />
        </PopoverPanel>
      )}
    </div>
  );
}
