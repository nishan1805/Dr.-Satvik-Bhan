"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatDay, formatShortDay, formatWeekday } from "@/lib/date";
import { DASHBOARD_MESSAGES } from "@/messages";

const TEXT = DASHBOARD_MESSAGES.trend;
const TICKS = 4;
/** Longest range whose days are all marked and named. */
const WEEK = 7;

type Point = { day: string; total: number };

/** A round top for the axis, in four equal steps of 1, 2 or 5 times ten. */
function axisMax(highest: number): number {
  const rough = Math.max(highest / TICKS, 1);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].find((factor) => factor * power >= rough) ?? 10;
  return step * power * TICKS;
}

/** The day under the pointer or picked with the arrow keys. */
function useActivePoint(count: number) {
  const [active, setActive] = useState<number | null>(null);
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left) / box.width;
    setActive(Math.min(count - 1, Math.max(0, Math.round(share * (count - 1)))));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const from = active ?? count - 1;
    setActive(Math.min(count - 1, Math.max(0, from + moves[event.key])));
  };
  return { active, onPointerMove, onKeyDown, clear: () => setActive(null) };
}

/** Line and soft fill, in a 100 × 100 box that stretches to the plot. */
function Shape({ xs, ys }: { xs: number[]; ys: number[] }) {
  const line = xs.map((x, index) => `${index ? "L" : "M"}${x} ${ys[index]}`).join(" ");
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full overflow-visible text-brand-500"
    >
      <path d={`${line} L100 100 L0 100 Z`} fill="currentColor" opacity="0.1" />
      <path
        d={line}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** The crosshair, the marks and the tooltip of the plot. */
function Marks({
  points,
  xs,
  ys,
  active,
}: {
  points: Point[];
  xs: number[];
  ys: number[];
  active: number | null;
}) {
  const marked = points.length <= WEEK ? xs.map((_, index) => index) : [];
  const shown = active === null ? marked : [...new Set([...marked, active])];
  return (
    <>
      {shown.map((index) => (
        <span
          key={index}
          aria-hidden
          className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500 ring-2 ring-white"
          style={{ left: `${xs[index]}%`, top: `${ys[index]}%` }}
        />
      ))}
      {active !== null && (
        <>
          <span
            aria-hidden
            className="absolute inset-y-0 w-px bg-brand-500/40"
            style={{ left: `${xs[active]}%` }}
          />
          <span
            role="status"
            className="pointer-events-none absolute top-0 whitespace-nowrap rounded-lg border border-line-soft bg-white px-2.5 py-1.5 text-xs shadow-popover"
            style={{ left: `${xs[active]}%`, transform: `translateX(-${xs[active]}%)` }}
          >
            <b className="font-semibold text-ink">{TEXT.point(points[active].total)}</b>
            <span className="text-subtle"> · {formatDay(points[active].day)}</span>
          </span>
        </>
      )}
    </>
  );
}

/** The same numbers as a table, for screen readers. */
function DataAsTable({ points }: { points: Point[] }) {
  return (
    <table className="sr-only">
      <caption>{TEXT.title}</caption>
      <thead>
        <tr>
          <th scope="col">{TEXT.day}</th>
          <th scope="col">{TEXT.count}</th>
        </tr>
      </thead>
      <tbody>
        {points.map((point) => (
          <tr key={point.day}>
            <th scope="row">{formatDay(point.day)}</th>
            <td>{point.total}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Enquiries per day. Point at it, or focus it and use the arrow keys. */
export function TrendChart({ points }: { points: Point[] }) {
  const { active, onPointerMove, onKeyDown, clear } = useActivePoint(points.length);
  const top = axisMax(Math.max(...points.map((point) => point.total)));
  const xs = points.map((_, index) =>
    points.length > 1 ? (index / (points.length - 1)) * 100 : 50,
  );
  const ys = points.map((point) => 100 - (point.total / top) * 100);
  const ticks = Array.from({ length: TICKS + 1 }, (_, index) => (top / TICKS) * (TICKS - index));
  const every = Math.ceil(points.length / WEEK);
  const name = points.length <= WEEK ? formatWeekday : formatShortDay;
  return (
    <div className="grid grid-cols-[2rem_1fr] gap-x-2 pr-4 pt-2">
      <div aria-hidden className="flex h-56 flex-col justify-between text-right">
        {ticks.map((tick) => (
          <span key={tick} className="h-0 -translate-y-2 text-[11px] text-subtle">
            {tick}
          </span>
        ))}
      </div>
      <div
        tabIndex={0}
        aria-label={TEXT.title}
        className="relative h-56 touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        onPointerMove={onPointerMove}
        onPointerDown={onPointerMove}
        onPointerLeave={clear}
        onKeyDown={onKeyDown}
        onBlur={clear}
      >
        <div aria-hidden className="absolute inset-0 flex flex-col justify-between">
          {ticks.map((tick) => (
            <span key={tick} className="h-px bg-line-soft" />
          ))}
        </div>
        <Shape xs={xs} ys={ys} />
        <Marks points={points} xs={xs} ys={ys} active={active} />
      </div>
      <div aria-hidden className="relative col-start-2 mt-2 h-4 text-[11px] text-subtle">
        {points.map((point, index) =>
          (points.length - 1 - index) % every ? null : (
            <span
              key={point.day}
              className="absolute whitespace-nowrap"
              style={{ left: `${xs[index]}%`, transform: `translateX(-${xs[index]}%)` }}
            >
              {name(point.day)}
            </span>
          ),
        )}
      </div>
      <DataAsTable points={points} />
    </div>
  );
}
