"use client";
import * as React from "react";
import { CalendarDays, Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { addDays, parseDay, rangeError, type DayRange } from "@/lib/reports/range";
import { cn } from "@/lib/utils";

const PRESETS = [
  { key: "7", label: "Last 7 days" },
  { key: "30", label: "Last 30 days" },
  { key: "90", label: "Last 90 days" },
  { key: "year", label: "This year" },
  { key: "all", label: "All time" },
] as const;

type Preset = (typeof PRESETS)[number]["key"];

export function presetRange(key: Preset, earliest: string, today: string): DayRange {
  if (key === "year") return { from: `${today.slice(0, 4)}-01-01`, to: today };
  if (key === "all") return { from: earliest < today ? earliest : today, to: today };
  return { from: addDays(today, 1 - Number(key)), to: today };
}

const short = (s: string, year: boolean) => parseDay(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}) });

/** "9 Nov – 8 Dec 2026", or "8 Dec 2026" for a single day. */
export function rangeLabel(r: DayRange) {
  if (r.from === r.to) return short(r.to, true);
  return `${short(r.from, r.from.slice(0, 4) !== r.to.slice(0, 4))} – ${short(r.to, true)}`;
}

export function DateRangeFilter({
  value,
  onChange,
  earliest,
  today,
  className,
}: {
  value: DayRange;
  onChange: (r: DayRange) => void;
  earliest: string;
  today: string;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(value);
  const [error, setError] = React.useState<string | null>(null);
  const match = (r: DayRange) => PRESETS.find((p) => {
    const q = presetRange(p.key, earliest, today);
    return q.from === r.from && q.to === r.to;
  });
  const applied = match(value);
  const picked = match(draft);

  function apply(next: DayRange) {
    setDraft(next);
    const e = rangeError(next, today);
    setError(e);
    if (!e) onChange(next);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o && error) {
          setDraft(value);
          setError(null);
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="outline" className={cn("justify-between gap-2.5 font-normal", className)} aria-label={`Date range: ${applied?.label ?? "Custom range"}, ${rangeLabel(value)}`}>
          <CalendarDays className="size-4 text-muted-foreground" />
          <span className="font-medium">{applied?.label ?? "Custom range"}</span>
          <span className="hidden text-muted-foreground sm:inline">{rangeLabel(value)}</span>
          <ChevronDown className="size-4 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" collisionPadding={16} className="w-[min(30rem,calc(100vw-2rem))] p-0">
        <div className="grid sm:grid-cols-[11rem_minmax(0,1fr)]">
          <ul className="grid grid-cols-2 gap-0.5 border-b border-border p-1.5 sm:grid-cols-1 sm:border-r sm:border-b-0">
            {PRESETS.map((p) => (
              <li key={p.key}>
                <button
                  type="button"
                  aria-pressed={picked?.key === p.key}
                  onClick={() => {
                    apply(presetRange(p.key, earliest, today));
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                    picked?.key === p.key ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted",
                  )}
                >
                  {p.label}
                  {picked?.key === p.key ? <Check className="size-4" /> : null}
                </button>
              </li>
            ))}
          </ul>
          <div className="grid content-start gap-3 p-4">
            <p className="text-sm font-medium">{picked?.label ?? "Custom range"}</p>
            <div className="grid gap-1.5">
              <Label htmlFor="range-from">From</Label>
              <Input
                id="range-from"
                type="date"
                aria-invalid={!!error || undefined}
                value={draft.from}
                max={draft.to && draft.to < today ? draft.to : today}
                onChange={(e) => apply({ ...draft, from: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="range-to">To</Label>
              <Input
                id="range-to"
                type="date"
                aria-invalid={!!error || undefined}
                value={draft.to}
                min={draft.from || undefined}
                max={today}
                onChange={(e) => apply({ ...draft, to: e.target.value })}
              />
            </div>
            {error ? <p role="alert" className="text-xs text-destructive">{error}</p> : null}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
