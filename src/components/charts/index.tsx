"use client";
import * as React from "react";
import type { Datum, ValueFormat } from "@/types";
import { cn } from "@/lib/utils";
import { formatCompact, formatNPR, formatNumber } from "@/lib/formatting";

const SERIES = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

export function formatValue(v: number, format: ValueFormat, compact = false): string {
  switch (format) {
    case "npr":
      return compact ? `NPR ${formatCompact(v)}` : formatNPR(v);
    case "km":
      return `${compact ? formatCompact(v) : formatNumber(v)} km`;
    case "percent":
      return `${v}%`;
    default:
      return compact ? formatCompact(v) : formatNumber(v);
  }
}

function niceScale(max: number, ticks = 4) {
  if (max <= 0) return { top: ticks, step: 1 };
  const raw = max / ticks;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw)!;
  return { top: step * ticks, step };
}

function useSize<T extends HTMLElement>() {
  const ref = React.useRef<T>(null);
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

function DataTable({ caption, rows, format }: { caption: string; rows: Datum[]; format: ValueFormat }) {
  return (
    // Tables ignore the 1px box sr-only sets, so a long one would still push the page taller.
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td>{formatValue(r.value, format)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const PAD = { top: 20, right: 12, bottom: 28, left: 60 };

export function TimeChart({
  points,
  format,
  kind,
  label,
  minHeight = 260,
}: {
  points: Datum[];
  format: ValueFormat;
  kind: "area" | "column";
  label: string;
  minHeight?: number;
}) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const height = Math.max(h, minHeight);
  const [active, setActive] = React.useState<number | null>(null);
  const n = points.length;
  const plotW = Math.max(w - PAD.left - PAD.right, 0);
  const plotH = height - PAD.top - PAD.bottom;
  const base = PAD.top + plotH;
  const { top, step } = niceScale(Math.max(...points.map((p) => p.value)));
  const band = plotW / n;
  const barW = Math.min(24, band * 0.56);

  const x = (i: number) =>
    kind === "column" ? PAD.left + band * (i + 0.5) : PAD.left + (n === 1 ? plotW / 2 : (i * plotW) / (n - 1));
  const y = (v: number) => base - (v / top) * plotH;

  const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(plotW / 56))));
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join(" ");
  const last = n - 1;

  function pick(clientX: number, rect: DOMRect) {
    const px = clientX - rect.left - PAD.left;
    const i = kind === "column" ? Math.floor(px / band) : Math.round(px / (plotW / Math.max(n - 1, 1)));
    setActive(Math.min(Math.max(i, 0), last));
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    setActive((a) => Math.min(Math.max((a ?? last) + (e.key === "ArrowRight" ? 1 : -1), 0), last));
  }

  const shown = active ?? null;
  const tipLeft = shown == null ? 0 : Math.min(Math.max(x(shown), 64), w - 64);

  return (
    <div ref={ref} className="relative h-full" style={{ minHeight }}>
      {w > 0 ? (
        <svg
          width={w}
          height={height}
          role="img"
          aria-label={`${label}. Use left and right arrow keys to read values.`}
          tabIndex={0}
          onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerLeave={() => setActive(null)}
          onFocus={() => setActive(last)}
          onBlur={() => setActive(null)}
          onKeyDown={onKeyDown}
          className="cursor-crosshair overflow-visible rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {Array.from({ length: 5 }, (_, t) => (
            <g key={t}>
              <line x1={PAD.left} x2={w - PAD.right} y1={y(t * step)} y2={y(t * step)} stroke="var(--border)" strokeWidth={1} />
              <text x={PAD.left - 10} y={y(t * step)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                {formatValue(t * step, format, true)}
              </text>
            </g>
          ))}
          {points.map((p, i) =>
            (last - i) % every === 0 ? (
              <text key={p.label} x={x(i)} y={height - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                {p.label}
              </text>
            ) : null,
          )}

          {kind === "area" ? (
            <>
              <path d={`${line} L${x(last)},${base} L${x(0)},${base} Z`} fill="var(--chart-1)" fillOpacity={0.1} />
              <path d={line} fill="none" stroke="var(--chart-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {shown != null ? (
                <line x1={x(shown)} x2={x(shown)} y1={PAD.top} y2={base} stroke="var(--foreground)" strokeOpacity={0.25} strokeWidth={1} />
              ) : null}
              <circle cx={x(shown ?? last)} cy={y(points[shown ?? last].value)} r={4.5} fill="var(--chart-1)" stroke="var(--card)" strokeWidth={2} />
            </>
          ) : (
            points.map((p, i) => {
              const yTop = y(p.value);
              const r = Math.min(4, base - yTop);
              const x0 = x(i) - barW / 2;
              return (
                <path
                  key={p.label}
                  d={`M${x0},${base} V${yTop + r} Q${x0},${yTop} ${x0 + r},${yTop} H${x0 + barW - r} Q${x0 + barW},${yTop} ${x0 + barW},${yTop + r} V${base} Z`}
                  fill="var(--chart-1)"
                  fillOpacity={shown == null || shown === i ? 1 : 0.4}
                  className="transition-[fill-opacity] duration-150"
                />
              );
            })
          )}

          {shown == null && points[last].value ? (
            <text
              x={x(last)}
              y={y(points[last].value) - 12}
              textAnchor={kind === "area" ? "end" : "middle"}
              className="fill-foreground text-xs font-semibold"
            >
              {formatValue(points[last].value, format, true)}
            </text>
          ) : null}
        </svg>
      ) : null}

      {shown != null && w > 0 ? (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-graphite px-3 py-2 text-white shadow-float"
          style={{ left: tipLeft, top: y(points[shown].value) - 14 }}
        >
          <p className="text-sm font-semibold">{formatValue(points[shown].value, format)}</p>
          <p className="text-xs text-white/70">{points[shown].label}</p>
        </div>
      ) : null}

      <DataTable caption={label} rows={points} format={format} />
    </div>
  );
}

export function SegmentBar({ parts: all, label }: { parts: Datum[]; label: string }) {
  // More parts than hues: the tail folds into "Other" rather than reusing a colour.
  const parts =
    all.length > SERIES.length
      ? [...all.slice(0, SERIES.length - 1), { label: "Other", value: all.slice(SERIES.length - 1).reduce((a, p) => a + p.value, 0) }]
      : all;
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  const share = (v: number) => Math.round((v / total) * 100);
  const pct = (v: number) => (v > 0 && share(v) === 0 ? "<1%" : `${share(v)}%`);

  return (
    <div>
      <div className="flex h-7 w-full gap-0.5" role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${p.value}`).join(", ")}`}>
        {parts.map((p, i) =>
          p.value > 0 ? (
            <div
              key={p.label}
              title={`${p.label}: ${p.value} (${pct(p.value)})`}
              className="flex min-w-9 items-center justify-center rounded px-1.5 text-[11px] font-semibold text-white tabular-nums transition-opacity hover:opacity-85"
              style={{ flexGrow: p.value, flexBasis: 0, background: SERIES[i % SERIES.length] }}
            >
              {pct(p.value)}
            </div>
          ) : null,
        )}
      </div>
      <ul className="mt-4 grid gap-2">
        {parts.map((p, i) => (
          <li key={p.label} className="flex items-center gap-2.5 text-sm">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: SERIES[i % SERIES.length] }} />
            <span className="min-w-0 flex-1 truncate text-muted-foreground">{p.label}</span>
            <span className="font-medium tabular-nums">{formatNumber(p.value)}</span>
            <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">{pct(p.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RankedBars({ items, format }: { items: Datum[]; format: ValueFormat }) {
  const sorted = [...items].sort((a, b) => b.value - a.value);
  const max = sorted[0]?.value || 1;
  return (
    <ul className="grid gap-3.5">
      {sorted.map((it) => (
        <li key={it.label} className="grid gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{it.label}</span>
            <span className="shrink-0 font-medium tabular-nums">{formatValue(it.value, format, true)}</span>
          </div>
          <div className="h-2 bg-muted/70">
            <div
              className="h-full rounded-r-[4px] bg-chart-1"
              style={{ width: `${(it.value / max) * 100}%` }}
              title={`${it.label}: ${formatValue(it.value, format)}`}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const W = 64;
  const H = 28;
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (W - 4) + 2, H - 3 - ((v - min) / span) * (H - 6)]);
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg width={W} height={H} aria-hidden className={cn("shrink-0", className)}>
      <polyline
        points={pts.map((p) => p.join(",")).join(" ")}
        fill="none"
        stroke="var(--muted-foreground)"
        strokeOpacity={0.45}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={lx} cy={ly} r={3} fill="var(--chart-1)" stroke="var(--card)" strokeWidth={1.5} />
    </svg>
  );
}
