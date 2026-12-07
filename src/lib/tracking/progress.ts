import type { VehiclePosition } from "@/types";

type Pt = number[]; // [lng, lat]

const M_PER_DEG = 111_320;
/** Older than this, a fix is shown as the last known position, never as live. */
export const LIVE_FOR_MS = 2 * 60_000;
/** Further than this from the planned line, the truck is reported off route instead of a percentage. */
export const OFF_ROUTE_M = 1_000;

export type TrackingState = "live" | "stale" | "none";

export function trackingState(p: VehiclePosition | undefined, now: number): TrackingState {
  if (!p) return "none";
  return now - Date.parse(p.at) <= LIVE_FOR_MS ? "live" : "stale";
}

function project(p: Pt, a: Pt, b: Pt) {
  const cos = Math.cos((p[1] * Math.PI) / 180);
  const ax = (b[0] - a[0]) * cos;
  const ay = b[1] - a[1];
  const len2 = ax * ax + ay * ay;
  const t = len2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * cos * ax + (p[1] - a[1]) * ay) / len2)) : 0;
  const off = Math.hypot((p[0] - a[0]) * cos - ax * t, p[1] - a[1] - ay * t) * M_PER_DEG;
  return { t, off, len: Math.sqrt(len2) * M_PER_DEG };
}

/** How far along the planned line the truck is, measured from the nearest point on the line. */
export function progressAlong(line: Pt[], at: { lat: number; lng: number }) {
  const p = [at.lng, at.lat];
  let total = 0;
  let best = { off: Infinity, done: 0 };
  for (let i = 1; i < line.length; i++) {
    const s = project(p, line[i - 1], line[i]);
    if (s.off < best.off) best = { off: s.off, done: total + s.t * s.len };
    total += s.len;
  }
  if (!total) return null;
  return {
    percent: Math.round((best.done / total) * 100),
    remainingKm: (total - best.done) / 1000,
    offRouteM: best.off,
    onRoute: best.off <= OFF_ROUTE_M,
  };
}
