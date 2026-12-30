"use client";
import { useState } from "react";
import { formatInr, formatPercent } from "@/lib/format";
import { lineSegments, niceTicks, type TrendPoint, type TrendSeries, type TrendValue } from "@/lib/trends";
import type { ProviderId } from "@/lib/types";

/**
 * A line chart drawn as plain SVG, so the site needs no chart library.
 *
 * Each provider keeps the same color AND shape everywhere, so the lines can be
 * told apart without seeing color. The colors are the Okabe-Ito set, which was
 * designed for colorblind readers, with lighter steps of them on the dark theme.
 * They live in globals.css (--chart-...).
 */
type Shape = "circle" | "square" | "diamond" | "up" | "down" | "plus" | "cross" | "bar" | "post" | "hourglass" | "ring";
const STYLES: Record<ProviderId, { color: string; shape: Shape }> = {
  wise: { color: "var(--chart-wise)", shape: "circle" },
  remitly: { color: "var(--chart-remitly)", shape: "square" },
  "western-union": { color: "var(--chart-western-union)", shape: "up" },
  ria: { color: "var(--chart-ria)", shape: "diamond" },
  moneygram: { color: "var(--chart-moneygram)", shape: "down" },
  crobo: { color: "var(--chart-crobo)", shape: "plus" },
  unplex: { color: "var(--chart-unplex)", shape: "hourglass" },
  // Black (white on the dark theme), so it is not mistaken for Wise's blue.
  "icici-money2india": { color: "var(--chart-icici)", shape: "bar" },
  // Not ranked today, so not drawn. These have a style ready in case that changes.
  xoom: { color: "#6a4ce2", shape: "cross" },
  lemfi: { color: "#8a5a00", shape: "post" },
  xpat: { color: "#64748b", shape: "ring" },
};

const SHAPES: Record<Shape, string> = {
  circle: "M-4.5,0a4.5,4.5 0 1,0 9,0a4.5,4.5 0 1,0 -9,0Z",
  square: "M-4,-4H4V4H-4Z",
  diamond: "M0,-5.5L5.5,0L0,5.5L-5.5,0Z",
  up: "M0,-5.5L5.5,4H-5.5Z",
  down: "M0,5.5L5.5,-4H-5.5Z",
  plus: "M-1.8,-5.5H1.8V-1.8H5.5V1.8H1.8V5.5H-1.8V1.8H-5.5V-1.8H-1.8Z",
  cross: "M-5,-3L-3,-5L0,-2L3,-5L5,-3L2,0L5,3L3,5L0,2L-3,5L-5,3L-2,0Z",
  bar: "M-5.5,-2.5H5.5V2.5H-5.5Z",
  post: "M-2.5,-5.5H2.5V5.5H-2.5Z",
  hourglass: "M-5,-5.5H5L1.5,0L5,5.5H-5L-1.5,0Z",
  ring: "M-5,0a5,5 0 1,0 10,0a5,5 0 1,0 -10,0ZM-2,0a2,2 0 1,1 4,0a2,2 0 1,1 -4,0Z",
};

export type TrendMetric = "inr" | "cost";

const METRICS: Record<
  TrendMetric,
  {
    read: (v: TrendValue) => number;
    market: (p: TrendPoint) => number;
    axis: (n: number) => string;
    full: (n: number) => string;
    /** Bigger is better for rupees; smaller is better for cost. Used to order the list under the chart. */
    bestFirst: 1 | -1;
  }
> = {
  inr: {
    read: (v) => v.inrReceived,
    market: (p) => p.marketInr,
    axis: (n) => `₹${n.toLocaleString("en-IN")}`,
    full: formatInr,
    bestFirst: -1,
  },
  cost: { read: (v) => v.costPercent, market: () => 0, axis: (n) => `${n.toFixed(1)}%`, full: formatPercent, bestFirst: 1 },
};

interface TrendChartProps {
  metric: TrendMetric;
  points: TrendPoint[];
  series: TrendSeries[];
  /** What the chart shows, for screen readers. The table on the page has every number. */
  label: string;
}

export function TrendChart({ metric, points, series, label }: TrendChartProps) {
  const [selected, setSelected] = useState(points.length - 1);
  const m = METRICS[metric];
  const point = points[selected];
  if (!point) return null;

  const readout = series
    .map((s) => ({ ...s, value: s.values[selected] }))
    .sort((a, b) => {
      if (!a.value || !b.value) return a.value ? -1 : b.value ? 1 : 0;
      return (m.read(a.value) - m.read(b.value)) * m.bestFirst;
    });

  const plot = { metric, points, series, label, selected, onSelect: setSelected };
  return (
    <div className="card p-3 sm:p-6">
      {/* Two drawings, so text stays readable on a phone instead of shrinking with the chart. */}
      <div className="sm:hidden">
        <Plot {...plot} width={320} height={280} />
      </div>
      <div className="hidden sm:block">
        <Plot {...plot} width={680} height={340} />
      </div>

      <div className="mt-3 border-t border-ink-100 pt-3 text-sm">
        <div className="font-medium text-ink-900">
          {point.longDate}
          <span className="font-normal text-ink-600">, {point.checkedLabel}</span>
        </div>
        <dl className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {readout.map((s) => (
            <div key={s.providerId} className="flex items-center gap-2">
              <svg width="26" height="14" viewBox="-13 -7 26 14" aria-hidden="true" className="shrink-0">
                <path d="M-13,0H13" stroke={STYLES[s.providerId].color} strokeWidth="2" />
                <path d={SHAPES[STYLES[s.providerId].shape]} fill={STYLES[s.providerId].color} />
              </svg>
              <dt className="text-ink-700">{s.name}</dt>
              <dd className="ml-auto tabular-nums text-ink-900">
                {s.value ? m.full(m.read(s.value)) : <span className="text-ink-500">No price</span>}
              </dd>
            </div>
          ))}
          <div className="flex items-center gap-2">
            <svg width="26" height="14" viewBox="-13 -7 26 14" aria-hidden="true" className="shrink-0">
              <path d="M-13,0H13" stroke="var(--color-ink-600)" strokeWidth="1.5" strokeDasharray="6 4" />
            </svg>
            <dt className="text-ink-700">Market rate, no fee</dt>
            <dd className="ml-auto tabular-nums text-ink-900">{m.full(m.market(point))}</dd>
          </div>
        </dl>
        <div className="mt-2 text-xs text-ink-500">Tap or point at a date on the chart to see its numbers here.</div>
      </div>
    </div>
  );
}

interface PlotProps extends TrendChartProps {
  selected: number;
  onSelect: (index: number) => void;
  width: number;
  height: number;
}

function Plot({ metric, points, series, label, selected, onSelect, width, height }: PlotProps) {
  const m = METRICS[metric];
  const left = metric === "inr" ? 54 : 40;
  const right = 24;
  const top = 12;
  const bottom = 40;

  const numbers = [
    ...points.map(m.market),
    ...series.flatMap((s) => s.values.flatMap((v) => (v ? [m.read(v)] : []))),
  ];
  const ticks = niceTicks(Math.min(...numbers), Math.max(...numbers));
  const low = ticks[0];
  const high = ticks[ticks.length - 1];
  const start = points[0].time;
  const span = points[points.length - 1].time - start;
  const x = (index: number) =>
    span === 0 ? (left + width - right) / 2 : left + 14 + ((points[index].time - start) / span) * (width - left - right - 14);
  const y = (value: number) => top + ((high - value) / (high - low)) * (height - top - bottom);
  const path = (dots: { index: number; value: number }[]) =>
    dots.map((d, i) => `${i === 0 ? "M" : "L"}${x(d.index).toFixed(1)},${y(d.value).toFixed(1)}`).join("");

  // Label dates from the newest back, skipping any that would overlap the one after it.
  const labeled = new Set<number>();
  let nextX = Infinity;
  for (let i = points.length - 1; i >= 0; i--) {
    if (nextX - x(i) >= 44) {
      labeled.add(i);
      nextX = x(i);
    }
  }

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="block h-auto w-full" role="img" aria-label={label}>
      {ticks.map((tick) => (
        <g key={tick}>
          <path d={`M${left},${y(tick)}H${width - right / 2}`} stroke="var(--color-ink-100)" />
          <text x={left - 6} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="var(--color-ink-600)">
            {m.axis(tick)}
          </text>
        </g>
      ))}
      <path d={`M${x(selected)},${top}V${height - bottom}`} stroke="var(--color-ink-300)" />
      {points.map(
        (p, i) =>
          labeled.has(i) && (
            <text key={p.time} x={x(i)} y={height - 22} textAnchor="middle" fontSize="11" fill="var(--color-ink-700)">
              {p.shortDate}
              <tspan x={x(i)} dy="14" fontSize="10" fill="var(--color-ink-500)">
                {p.timeOfDay ?? "no time"}
              </tspan>
            </text>
          ),
      )}

      <path
        d={path(points.map((p, index) => ({ index, value: m.market(p) })))}
        fill="none"
        stroke="var(--color-ink-600)"
        strokeWidth="1.5"
        strokeDasharray="6 4"
      />
      {series.map((s) =>
        lineSegments(s.values.map((v) => (v ? m.read(v) : null))).map((segment) => (
          <path
            key={`${s.providerId}-${segment[0].index}`}
            d={path(segment)}
            fill="none"
            stroke={STYLES[s.providerId].color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )),
      )}
      {series.map((s) =>
        s.values.map(
          (v, i) =>
            v && (
              <path
                key={`${s.providerId}-${points[i].time}`}
                d={SHAPES[STYLES[s.providerId].shape]}
                transform={`translate(${x(i).toFixed(1)},${y(m.read(v)).toFixed(1)})`}
                fill={STYLES[s.providerId].color}
                stroke="var(--color-surface)"
                strokeWidth="1.5"
                paintOrder="stroke"
              />
            ),
        ),
      )}

      {/* Invisible columns, much wider than the dots, so a finger can hit them. */}
      {points.map((p, i) => {
        const from = i === 0 ? 0 : (x(i - 1) + x(i)) / 2;
        const to = i === points.length - 1 ? width : (x(i) + x(i + 1)) / 2;
        return (
          <rect
            key={p.time}
            x={from}
            y={0}
            width={to - from}
            height={height}
            fill="transparent"
            onPointerEnter={() => onSelect(i)}
            onClick={() => onSelect(i)}
          />
        );
      })}
    </svg>
  );
}
