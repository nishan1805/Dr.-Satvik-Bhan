"use client";

import type { ReactNode } from "react";
import { UI_MESSAGES } from "@/messages";
import { Checkbox } from "../form/checkbox";

export type Column<Row> = {
  key: string;
  header: string;
  /** `index` is the row's place on this page, from 0. */
  cell: (row: Row, index: number) => ReactNode;
  /** The heading is only for screen readers, such as over row actions. */
  isHeaderHidden?: boolean;
};

const HEAD = "whitespace-nowrap px-2.5 py-3 text-left text-xs font-semibold uppercase text-subtle";
// Wide screens may wrap long text to fit; narrow ones keep one line and scroll.
const BODY = "px-2.5 py-4 text-sm text-text max-lg:whitespace-nowrap";
// Row actions stay in view while the other columns scroll under them.
const PINNED = "bg-inherit lg:sticky lg:right-0";
const NONE: ReadonlySet<string> = new Set();

/** Table, with row selection when `onSelect` is given. It keeps its columns on small screens and scrolls sideways. */
export function DataTable<Row>({
  columns,
  rows,
  rowId,
  selected = NONE,
  labels,
  onSelect,
}: {
  columns: Column<Row>[];
  rows: Row[];
  rowId: (row: Row) => string;
  selected?: ReadonlySet<string>;
  labels?: { selectAll: string; select: (row: Row) => string };
  onSelect?: (selected: Set<string>) => void;
}) {
  const ids = rows.map(rowId);
  const count = ids.filter((id) => selected.has(id)).length;
  const selection = onSelect && labels ? { onSelect, labels } : null;
  const toggle = (id: string, isOn: boolean) =>
    onSelect?.(new Set(isOn ? [...selected, id] : [...selected].filter((other) => other !== id)));
  return (
    <>
      <p className="px-4 pb-2 text-[11px] text-subtle lg:hidden">{UI_MESSAGES.scrollHint}</p>
      {/* Menus open in the top layer, so this scrolling box does not cut them off. */}
      {/* `relative` keeps the hidden heading labels inside the box. */}
      <div className="relative overflow-x-auto">
        <table className="w-full border-collapse">
          <thead className="border-y border-line-soft">
            <tr className="bg-panel">
              {selection && (
                <th scope="col" className="w-14 pl-2">
                  <Checkbox
                    label={selection.labels.selectAll}
                    checked={count > 0 && count === ids.length}
                    mixed={count > 0 && count < ids.length}
                    onChange={(isOn) => selection.onSelect(new Set(isOn ? ids : []))}
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`${HEAD} ${column.isHeaderHidden ? PINNED : ""}`}
                >
                  <span className={column.isHeaderHidden ? "sr-only" : ""}>{column.header}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const id = rowId(row);
              return (
                <tr
                  key={id}
                  className={`border-b border-line-soft ${selected.has(id) ? "bg-brand-50" : "bg-white"}`}
                >
                  {selection && (
                    <td className="w-14 pl-2">
                      <Checkbox
                        label={selection.labels.select(row)}
                        checked={selected.has(id)}
                        onChange={(isOn) => toggle(id, isOn)}
                      />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`${BODY} ${column.isHeaderHidden ? PINNED : ""}`}
                    >
                      {column.cell(row, index)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
