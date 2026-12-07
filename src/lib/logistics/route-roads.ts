import type { RouteConditionSummary } from "./suitability";

type Pt = number[]; // [lng, lat]

export interface RoadState {
  name: string;
  line: Pt[];
  /** How far the drawn line may sit from the real road: wider for unmapped corridors. */
  toleranceM: number;
  grade: "good" | "fair" | "poor" | "very_poor" | null;
  closed: boolean;
  unverified: boolean;
  label: string;
}

const M_PER_DEG = 111_320;
const STEP_M = 200;
/** A road only counts when the route runs along it, not when it just crosses it. */
const MIN_SHARED_M = 600;

function metres(a: Pt, b: Pt, cosLat: number) {
  return Math.hypot((a[0] - b[0]) * cosLat, a[1] - b[1]) * M_PER_DEG;
}

function toSegment(p: Pt, a: Pt, b: Pt, cosLat: number) {
  const ax = (b[0] - a[0]) * cosLat;
  const ay = b[1] - a[1];
  const len = ax * ax + ay * ay;
  const t = len ? Math.max(0, Math.min(1, (((p[0] - a[0]) * cosLat) * ax + (p[1] - a[1]) * ay) / len)) : 0;
  return metres(p, [a[0] + (b[0] - a[0]) * t, a[1] + ay * t], cosLat);
}

function sample(route: Pt[]): Pt[] {
  const out: Pt[] = route.length ? [route[0]] : [];
  for (const p of route) {
    const last = out[out.length - 1];
    if (metres(p, last, Math.cos((p[1] * Math.PI) / 180)) >= STEP_M) out.push(p);
  }
  return out;
}

// ponytail: brute-force distance on a 200 m sample with a bbox prefilter; index the roads (R-tree) once the network has thousands of segments.
export function roadsOnRoute(route: Pt[], roads: RoadState[]): RoadState[] {
  const pts = sample(route);
  return roads.filter((r) => {
    if (r.line.length < 2) return false;
    const pad = r.toleranceM / M_PER_DEG / 0.8;
    const lngs = r.line.map((p) => p[0]);
    const lats = r.line.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...lngs) - pad, Math.max(...lngs) + pad, Math.min(...lats) - pad, Math.max(...lats) + pad];
    let shared = 0;
    for (const p of pts) {
      if (p[0] < x0 || p[0] > x1 || p[1] < y0 || p[1] > y1) continue;
      const cosLat = Math.cos((p[1] * Math.PI) / 180);
      for (let i = 1; i < r.line.length; i++) {
        if (toSegment(p, r.line[i - 1], r.line[i], cosLat) <= r.toleranceM) {
          shared += STEP_M;
          break;
        }
      }
      if (shared >= MIN_SHARED_M) return true;
    }
    return false;
  });
}

const GRADES = ["good", "fair", "poor", "very_poor"] as const;

/** No surveyed road on the route leaves the condition unknown, never assumed good. */
export function summariseRoute(hits: RoadState[]): RouteConditionSummary & { warnings: string[] } {
  let worst: RouteConditionSummary["worstCondition"] = "unknown";
  for (const h of hits) {
    if (h.grade && (worst === "unknown" || GRADES.indexOf(h.grade) > GRADES.indexOf(worst))) worst = h.grade;
  }
  const warnings = hits.flatMap((h) =>
    h.closed
      ? [`${h.name} is closed: ${h.label.toLowerCase()}.`]
      : h.unverified
        ? [`Unverified report on ${h.name}: ${h.label.toLowerCase()}.`]
        : h.grade === "poor" || h.grade === "very_poor"
          ? [`${h.name}: ${h.label.toLowerCase()}.`]
          : [],
  );
  return {
    hasActiveClosure: hits.some((h) => h.closed),
    hasUnverifiedHazard: hits.some((h) => h.unverified),
    worstCondition: worst,
    warnings,
  };
}
