"use client";
import { Download, FileSpreadsheet } from "lucide-react";
import type { Datum } from "@/types";
import { Button } from "@/components/ui/button";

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

export function tally<T>(items: T[], key: (t: T) => string, value: (t: T) => number = () => 1): Datum[] {
  const m = new Map<string, number>();
  for (const it of items) m.set(key(it), (m.get(key(it)) ?? 0) + value(it));
  return [...m].map(([label, v]) => ({ label, value: v })).sort((a, b) => b.value - a.value);
}

export const day = (iso: string) => iso.slice(0, 10);

export interface Dataset {
  key: string;
  title: string;
  description: string;
  count: number;
  download: () => void;
}

export function Downloads({ datasets }: { datasets: Dataset[] }) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <header className="border-b border-border px-5 py-4">
        <h3 className="font-semibold">Downloads</h3>
      </header>
      <ul className="divide-y divide-border">
        {datasets.map((d) => (
          <li key={d.key} className="flex flex-wrap items-center gap-4 px-5 py-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
              <FileSpreadsheet className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{d.title}</span>
              <span className="block text-sm text-muted-foreground">{d.description}</span>
            </span>
            <span className="text-sm tabular-nums text-muted-foreground">
              {d.count} {d.count === 1 ? "row" : "rows"}
            </span>
            <Button variant="outline" onClick={d.download} disabled={!d.count}>
              <Download /> Download CSV
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
