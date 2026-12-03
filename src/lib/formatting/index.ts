import type { Unit } from "@/types";

/** NPR 1,000 — symbol + space + amount (Nepal convention). */
export function formatNPR(amount: number | null | undefined): string {
  if (amount == null) return "—";
  return `NPR ${Math.round(amount).toLocaleString("en-IN")}`;
}

export function formatNumber(n: number | null | undefined, digits = 0): string {
  if (n == null) return "—";
  return n.toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

const UNIT_LABEL: Record<Unit, string> = {
  piece: "piece",
  kg: "kg",
  tonne: "t",
  m3: "m³",
  bag: "bag",
  trip: "trip",
  hour: "hr",
  day: "day",
  month: "month",
};

export function unitLabel(u: Unit): string {
  return UNIT_LABEL[u] ?? u;
}

export function formatDistanceKm(km: number | null | undefined): string {
  if (km == null) return "—";
  return `${km.toFixed(1)} km`;
}

export function formatDuration(min: number | null | undefined): string {
  if (min == null) return "—";
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

/** Presented in Asia/Kathmandu. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Kathmandu",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", {
    timeZone: "Asia/Kathmandu",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Human "age" of a timestamp — used to show data freshness/staleness. */
export function freshnessLabel(iso: string | null | undefined): {
  text: string;
  stale: boolean;
} {
  if (!iso) return { text: "unknown", stale: true };
  const ms = Date.now() - new Date(iso).getTime();
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor(ms / 3_600_000);
  if (hours < 1) return { text: "updated just now", stale: false };
  if (hours < 24) return { text: `updated ${hours} h ago`, stale: false };
  if (days < 7) return { text: `updated ${days} d ago`, stale: false };
  return { text: `updated ${days} d ago`, stale: true };
}

export function sentenceFromSnake(s: string): string {
  const t = s.replace(/[_-]+/g, " ").toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const COMPACT = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

/** Lakh/crore compact form: 4,02,000 → 4L, 1,20,00,000 → 1.2Cr. */
export function formatCompact(n: number): string {
  return COMPACT.format(n);
}
