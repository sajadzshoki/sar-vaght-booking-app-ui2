import { useId, useState, type ReactNode } from "react";
import { IconTrendingDown, IconTrendingUp, type Icon } from "@tabler/icons-react";
import { smoothPath, toPoints } from "@/lib/chart";
import { cn } from "@/utils/cn";
import { a, digits, fmt, money, percent } from "./format";
import { tones, type Tone } from "./Controls";

const colors: Record<Tone, string> = {
  green: "text-chart-green",
  blue: "text-chart-blue",
  primary: "text-primary",
  orange: "text-chart-orange",
  red: "text-chart-rose",
  muted: "text-quiet",
};

function Fill({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="currentColor" stopOpacity=".23" />
        <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
      </linearGradient>
    </defs>
  );
}

export function StatCard({
  label,
  value,
  icon: Glyph,
  tone = "primary",
  change,
  series,
  unit,
  onClick,
  caption,
}: {
  label: string;
  value: number;
  icon: Icon;
  tone?: Tone;
  change?: number;
  series?: number[];
  unit?: string;
  onClick?: () => void;
  caption?: ReactNode;
}) {
  const id = useId();
  const path = series && smoothPath(toPoints(series, 100, 36, 3));
  const Trend = change && change < 0 ? IconTrendingDown : IconTrendingUp;
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      className={cn(
        "flex min-w-0 flex-col gap-1.5 rounded-md border border-line bg-paper px-4 py-3 text-start 2xl:py-4",
        onClick && "pressable hover:border-primary/40",
      )}
    >
      <span className="flex w-full items-center gap-2 text-data font-semibold text-text-muted">
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-control", tones[tone])}>
          <Glyph className="icon-md" />
        </span>
        {label}
      </span>
      <span className="flex flex-wrap items-baseline gap-x-1">
        <b className={cn(value >= 100000000 ? "text-title 2xl:text-hero" : "text-hero", "leading-9")}>
          {fmt(value)}
        </b>
        {unit && <span className="text-small text-quiet">{unit}</span>}
      </span>
      {caption ||
        (change !== undefined && (
          <span className="flex w-full items-center justify-between gap-1">
            <span
              className={cn(
                "inline-flex items-center gap-1 text-small font-bold",
                change < 0 ? "text-danger" : "text-success",
              )}
              title={a.comparison}
            >
              <Trend className="icon-sm" aria-label={change < 0 ? a.decline : a.growth} />
              <bdi>{percent(Math.abs(change))}</bdi>
            </span>
            {path && (
              <svg
                aria-hidden
                className={cn("h-7 w-2/5 max-w-24 overflow-visible", colors[tone])}
                viewBox="0 0 100 36"
                preserveAspectRatio="none"
              >
                <Fill id={id} />
                <path d={`${path} L97 36 H3 Z`} fill={`url(#${id})`} />
                <path
                  d={path}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  vectorEffect="non-scaling-stroke"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </span>
        ))}
    </Tag>
  );
}

function compact(n: number) {
  const divisor = Math.abs(n) >= 1000000 ? 1000000 : Math.abs(n) >= 1000 ? 1000 : 1;
  return divisor === 1 ? fmt(n) : `${digits(String(n / divisor))} ${divisor === 1000 ? a.thousand : a.million}`;
}

export type ChartPoint = { label: string; period: string; value: number; previous: number };
export function TrendChart({
  points,
  monetary,
  label,
}: {
  points: ChartPoint[];
  monetary: boolean;
  label: string;
}) {
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const current = points.map((p) => p.value),
    previous = points.map((p) => p.previous);
  // A refund can put an entire period below zero. Bound the tick count using both extremes.
  const peak = Math.max(0, ...current, ...previous);
  const min = Math.min(0, ...current, ...previous);
  const rawStep = Math.max(1, (peak - min) / 4);
  const base = 10 ** Math.floor(Math.log10(rawStep));
  const step = Math.ceil(rawStep / base) * base;
  const low = Math.floor(min / step) * step;
  const high = min === 0 ? step * 4 : Math.ceil(peak / step) * step;
  const y = (v: number) => 100 - (100 * (v - low)) / (high - low);
  const x = (i: number) => (points.length === 1 ? 50 : (i / (points.length - 1)) * 100);
  const line = (vs: number[]) => smoothPath(vs.map((v, i) => ({ x: x(i) * 6, y: y(v) * 2 })));
  const ticks = Array.from({ length: high / step - low / step + 1 }, (_, i) => high - i * step);
  const labels = new Set(Array.from({ length: 6 }, (_, i) => Math.round((i * (points.length - 1)) / 5)));
  const focus = hover ?? points.length - 1;
  return (
    <div dir="ltr" className="flex flex-1 gap-3 pt-3 text-small text-quiet" role="group" aria-label={label}>
      <div className="flex shrink-0 flex-col justify-between pb-7 text-end" dir="rtl">
        {ticks.map((n) => (
          <span key={n} className="leading-none">
            {compact(n)}
          </span>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 pe-2">
        <div
          className="relative my-1.5 min-h-plot flex-1"
          onPointerLeave={() => setHover(null)}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setHover(
              Math.max(
                0,
                Math.min(
                  points.length - 1,
                  Math.round(((e.clientX - rect.left) / rect.width) * (points.length - 1)),
                ),
              ),
            );
          }}
        >
          {ticks.map((n) => (
            <div
              key={n}
              style={{ top: `${y(n)}%` }}
              className="absolute inset-x-0 border-t border-dashed border-line"
            />
          ))}
          <svg
            aria-hidden
            className="absolute inset-0 size-full overflow-visible text-primary"
            viewBox="0 0 600 200"
            preserveAspectRatio="none"
          >
            <Fill id={id} />
            {points.length > 1 && (
              <>
                <path d={`${line(current)} L600 ${y(0) * 2} H0 Z`} fill={`url(#${id})`} />
                <path
                  d={line(previous)}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  opacity=".38"
                  strokeDasharray="5 5"
                  vectorEffect="non-scaling-stroke"
                  strokeLinecap="round"
                />
                <path
                  d={line(current)}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  vectorEffect="non-scaling-stroke"
                  strokeLinecap="round"
                />
              </>
            )}
          </svg>
          {points.map((p, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${p.label}: ${fmt(p.value)}`}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              onClick={() => setHover(i)}
              style={{ insetInlineStart: `${x(i)}%`, top: `${y(p.value)}%` }}
              className={cn(
                "absolute grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full",
                focus !== i && "opacity-0",
              )}
            >
              <span className="size-3 rounded-full border-3 border-paper bg-primary ring-4 ring-primary/15" />
            </button>
          ))}
          {hover !== null && points[hover] && (
            <div
              className="pointer-events-none absolute top-0 h-full border-s border-dashed border-primary/40"
              style={{ insetInlineStart: `${x(hover)}%` }}
            >
              <div
                dir="rtl"
                className={cn(
                  "admin-popup absolute top-1 flex w-max flex-col gap-1 rounded-sm border border-line bg-paper p-3 text-text",
                  x(hover) > 50 ? "start-full ms-2" : "end-full me-2",
                )}
              >
                <strong>{points[hover].period}</strong>
                <span className="text-primary">
                  {a.currentPeriod}: {monetary ? money(points[hover].value) : fmt(points[hover].value)}
                </span>
                <span>
                  {a.previousPeriod}: {monetary ? money(points[hover].previous) : fmt(points[hover].previous)}
                </span>
              </div>
            </div>
          )}
        </div>
        <div className="flex justify-between gap-1 whitespace-nowrap">
          {points.map(
            (p, i) =>
              labels.has(i) && (
                <span key={i} dir="rtl" className="text-center">
                  {p.label}
                </span>
              ),
          )}
        </div>
      </div>
    </div>
  );
}

type Slice = { label: string; count: number; tone: Tone; open?: () => void };
export function RingChart({ parts, label }: { parts: Slice[]; label: string }) {
  const total = parts.reduce((s, p) => s + p.count, 0);
  const [focused, setFocused] = useState<number | null>(null);
  const part = focused === null ? null : parts[focused];
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 pt-1">
      <div className="relative grid size-40 place-items-center">
        <svg viewBox="0 0 120 120" className="absolute inset-0 size-full -rotate-90" aria-hidden>
          {parts.map((p, i) => {
            const offset = (parts.slice(0, i).reduce((s, item) => s + item.count, 0) / total) * 100;
            const length = (p.count / total) * 100;
            return (
              p.count > 0 && (
                <circle
                  key={p.label}
                  cx="60"
                  cy="60"
                  r="51"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="13"
                  pathLength="100"
                  strokeDasharray={`${Math.max(0.15, length - (length === 100 ? 0 : 0.85))} 100`}
                  strokeDashoffset={-offset}
                  onPointerEnter={() => setFocused(i)}
                  onPointerLeave={() => setFocused(null)}
                  onClick={p.open}
                  className={cn(
                    colors[p.tone],
                    "transition-motion",
                    focused !== null && i !== focused && "opacity-35",
                    p.open && "cursor-pointer",
                  )}
                />
              )
            );
          })}
        </svg>
        <div className="pointer-events-none flex flex-col items-center">
          <strong className="text-figure">
            {part ? percent(Math.round((100 * part.count) / total)) : fmt(total)}
          </strong>
          <span className="text-small text-quiet">{part?.label ?? label}</span>
        </div>
      </div>
      <div className="grid w-full grid-cols-2 gap-x-4 gap-y-1.5">
        {parts.map((p, i) => {
          const Tag = p.open ? "button" : "div";
          return (
            <Tag
              key={p.label}
              onPointerEnter={() => setFocused(i)}
              onPointerLeave={() => setFocused(null)}
              onClick={p.open}
              className="flex min-h-7 items-center gap-1.5 text-small"
            >
              <span className={cn("size-2.5 rounded-full bg-current", colors[p.tone])} />
              <span className="me-auto text-text-muted">{p.label}</span>
              <b>{fmt(p.count)}</b>
            </Tag>
          );
        })}
      </div>
    </div>
  );
}
