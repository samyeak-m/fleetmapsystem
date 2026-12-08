import type { Datum } from "@/types";

export interface DayRange {
  from: string;
  to: string;
}

export type Grain = "day" | "week" | "month";

const DAY = 86_400_000;

/** Local calendar day as YYYY-MM-DD. */
export const localDay = (t: number | string | Date) => new Date(t).toLocaleDateString("en-CA");

/** YYYY-MM-DD read as local midnight; `new Date("2026-12-08")` would be UTC. */
export function parseDay(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const addDays = (s: string, n: number) => {
  const d = parseDay(s);
  d.setDate(d.getDate() + n);
  return localDay(d);
};

export const inRange = (iso: string, r: DayRange) => {
  const d = localDay(iso);
  return d >= r.from && d <= r.to;
};

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Null when the range is usable, otherwise what is wrong with it. */
export function rangeError(r: DayRange, today: string): string | null {
  if (!ISO_DAY.test(r.from) || !ISO_DAY.test(r.to)) return "Choose both a start and an end date.";
  if (r.from > today || r.to > today) return "Dates can't be in the future.";
  if (r.from > r.to) return "The start date must be on or before the end date.";
  return null;
}

export const grainOf = (r: DayRange): Grain => {
  const days = Math.round((parseDay(r.to).getTime() - parseDay(r.from).getTime()) / DAY) + 1;
  return days <= 31 ? "day" : days <= 26 * 7 ? "week" : "month";
};

function bucketStart(d: Date, grain: Grain): Date {
  const b = new Date(d.getFullYear(), d.getMonth(), grain === "month" ? 1 : d.getDate());
  if (grain === "week") b.setDate(b.getDate() - ((b.getDay() + 6) % 7));
  return b;
}

/** Sums `value` into day, week (Monday start) or month buckets covering the range, oldest first. */
export function timeline<T>(items: T[], at: (t: T) => string, value: (t: T) => number, r: DayRange): { grain: Grain; points: Datum[] } {
  const grain = grainOf(r);
  const end = parseDay(r.to);
  const keys: string[] = [];
  const labels: string[] = [];
  for (const d = bucketStart(parseDay(r.from), grain); d <= end; grain === "month" ? d.setMonth(d.getMonth() + 1) : d.setDate(d.getDate() + (grain === "week" ? 7 : 1))) {
    keys.push(localDay(d));
    labels.push(d.toLocaleString("en-GB", grain === "month" ? { month: "short", year: "numeric" } : { day: "numeric", month: "short" }));
  }
  const sums = new Map(keys.map((k) => [k, 0]));
  for (const it of items) {
    if (!inRange(at(it), r)) continue;
    const k = localDay(bucketStart(new Date(at(it)), grain));
    sums.set(k, (sums.get(k) ?? 0) + value(it));
  }
  return { grain, points: keys.map((k, i) => ({ label: labels[i], value: sums.get(k) ?? 0 })) };
}
