"use client";
import * as React from "react";
import { ChevronRight, Download } from "lucide-react";
import type { Datum, OrderStatus, ValueFormat } from "@/types";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { TimeChart } from "@/components/charts";
import { timeline, type DayRange } from "@/lib/reports/range";
import { formatNumber } from "@/lib/formatting";
import { cn } from "@/lib/utils";

export type Column<T> = [header: string, value: (row: T) => string | number | boolean | null | undefined];

function cell(v: unknown): string {
  let s = v == null ? "" : String(v);
  // A text cell starting with = + - @ runs as a formula in Excel.
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function CsvButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <Button variant="outline" size="sm" onClick={onClick} disabled={disabled}>
      <Download className="size-4" />
      Download CSV
    </Button>
  );
}

export function downloadCsv<T>(name: string, rows: T[], columns: Column<T>[]) {
  const lines = [columns.map(([h]) => cell(h)), ...rows.map((r) => columns.map(([, get]) => cell(get(r))))];
  const blob = new Blob(["﻿" + lines.map((l) => l.join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `buildhaul-${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const ENQUIRY: OrderStatus[] = ["enquiry_submitted", "awaiting_supplier"];
export const QUOTED: OrderStatus[] = ["quotation_received", "awaiting_buyer_approval"];
export const BOOKED: OrderStatus[] = ["confirmed", "awaiting_dispatch", "assigned", "ready_for_pickup", "picked_up", "in_transit"];
export const MISSED: OrderStatus[] = ["failed_delivery", "cancelled", "rejected"];

export const PIPELINE: { label: string; statuses: OrderStatus[] }[] = [
  { label: "Enquiry", statuses: ENQUIRY },
  { label: "Quoted", statuses: QUOTED },
  { label: "In progress", statuses: BOOKED },
  { label: "Delivered", statuses: ["delivered"] },
];

export function tally<T>(items: T[], key: (t: T) => string, value: (t: T) => number = () => 1): Datum[] {
  const m = new Map<string, number>();
  for (const it of items) m.set(key(it), (m.get(key(it)) ?? 0) + value(it));
  return [...m].map(([label, v]) => ({ label, value: v })).sort((a, b) => b.value - a.value);
}

export const day = (iso: string) => iso.slice(0, 10);

export interface Dataset {
  key: string;
  title: string;
  count: number;
  download: () => void;
}

const plural = (n: number, one: string, many = `${one}s`) => `${formatNumber(n)} ${n === 1 ? one : many}`;

export function ExportMenu({ datasets }: { datasets: Dataset[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          <Download className="size-4" />
          Export CSV
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {datasets.map((d) => (
          <DropdownMenuItem key={d.key} disabled={!d.count} onSelect={d.download} className="justify-between">
            {d.title}
            <span className="text-xs text-muted-foreground tabular-nums">{plural(d.count, "row")}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface Stage {
  label: string;
  count: number;
  note: string;
}

/** Stages left to right, then one stage that fell out of the flow. */
export function StageStrip({ title, total, stages, tail }: { title: string; total: number; stages: Stage[]; tail: Stage }) {
  const most = Math.max(1, ...stages.map((s) => s.count));
  return (
    <section className="rounded-xl border border-border bg-card shadow-xs">
      <header className="flex items-baseline gap-2 border-b border-border px-5 py-3.5">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="text-sm text-muted-foreground tabular-nums">{formatNumber(total)}</span>
      </header>
      <div className="grid grid-cols-2 gap-px bg-border lg:grid-cols-[repeat(var(--n),minmax(0,1fr))_minmax(0,0.8fr)]" style={{ "--n": stages.length } as React.CSSProperties}>
        {stages.map((s, i) => (
          <div key={s.label} className="relative min-w-0 bg-card px-4 py-4 sm:px-5">
            {i < stages.length - 1 ? (
              <ChevronRight aria-hidden className="absolute -right-2.5 top-1/2 z-10 hidden size-5 -translate-y-1/2 rounded-full border border-border bg-card p-0.5 text-muted-foreground lg:block" />
            ) : null}
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">{formatNumber(s.count)}</p>
            <p className="text-xs text-muted-foreground tabular-nums">{s.note}</p>
            <div className="mt-3 h-1.5 bg-muted/70" title={`${s.label}: ${formatNumber(s.count)}`}>
              <div className="h-full rounded-r-[4px] bg-chart-1" style={{ width: `${(s.count / most) * 100}%` }} />
            </div>
          </div>
        ))}
        <div className={cn("bg-card px-4 py-4 sm:px-5 lg:col-span-1", stages.length % 2 === 0 && "col-span-2")}>
          <p className="text-sm text-muted-foreground">{tail.label}</p>
          <p className={cn("mt-1 font-display text-2xl font-bold tabular-nums", tail.count && "text-destructive")}>{formatNumber(tail.count)}</p>
          <p className="text-xs text-muted-foreground tabular-nums">{tail.note}</p>
        </div>
      </div>
    </section>
  );
}

export interface TrendMetric<T> {
  key: string;
  label: string;
  format: ValueFormat;
  of: (t: T) => number;
}

const GRAIN_WORD = { day: "day", week: "week", month: "month" };

export function TrendCard<T>({
  noun,
  items,
  at,
  metrics,
  range,
  className,
}: {
  noun: string;
  items: T[];
  at: (t: T) => string;
  metrics: TrendMetric<T>[];
  range: DayRange;
  className?: string;
}) {
  const [metric, setMetric] = React.useState(metrics[0]);
  const { grain, points } = React.useMemo(() => timeline(items, at, metric.of, range), [items, at, metric, range]);
  const heading = `${noun} by ${GRAIN_WORD[grain]}`;
  return (
    <section className={cn("flex min-w-0 flex-col rounded-xl border border-border bg-card p-5 shadow-xs", className)}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">{heading}</h3>
        <div role="group" aria-label="Measure" className="inline-flex rounded-md border border-border p-0.5">
          {metrics.map((m) => (
            <button
              key={m.key}
              type="button"
              aria-pressed={m.key === metric.key}
              onClick={() => setMetric(m)}
              className={cn(
                "rounded px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                m.key === metric.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </header>
      <div className="mt-4 min-h-0 flex-1">
        <TimeChart key={metric.key} points={points} format={metric.format} kind="column" label={`${heading}, ${metric.label.toLowerCase()}`} minHeight={240} />
      </div>
    </section>
  );
}

export interface Outcome {
  label: string;
  count: number;
  dot: string;
}

/** A headline rate, a split bar and the count behind each part. */
export function OutcomeCard({ title, rate, rateNote, parts, className }: { title: string; rate: string; rateNote: string; parts: Outcome[]; className?: string }) {
  const total = parts.reduce((a, p) => a + p.count, 0);
  return (
    <section className={cn("flex min-w-0 flex-col rounded-xl border border-border bg-card p-5 shadow-xs", className)}>
      <h3 className="text-sm font-semibold">{title}</h3>
      <div className="mt-4 flex items-baseline gap-2">
        <span className="font-display text-3xl font-bold tabular-nums">{rate}</span>
        <span className="text-sm text-muted-foreground">{rateNote}</span>
      </div>
      {total ? (
        <div className="mt-4 flex h-2 gap-0.5" role="img" aria-label={parts.map((o) => `${o.label} ${o.count}`).join(", ")}>
          {parts.map((o) =>
            o.count ? <span key={o.label} className={cn("rounded-[2px]", o.dot)} style={{ flexGrow: o.count, flexBasis: 0 }} title={`${o.label}: ${o.count}`} /> : null,
          )}
        </div>
      ) : null}
      <ul className="mt-4 divide-y divide-border border-y border-border">
        {parts.map((o) => (
          <li key={o.label} className="flex items-center gap-2.5 py-2.5 text-sm">
            <span aria-hidden className={cn("size-2 shrink-0 rounded-full", o.dot)} />
            <span className="flex-1">{o.label}</span>
            <span className="font-medium tabular-nums">{formatNumber(o.count)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
