import type { VehiclePosition } from "@/types";
import type { DeliveryLeg, RoutePlan } from "@/lib/network/types";

type Pt = [number, number]; // [lng, lat]

export type SpotSource = "gps" | "status" | "estimate" | "planned";

export interface TruckSpot {
  leg: DeliveryLeg;
  lat: number;
  lng: number;
  source: SpotSource;
  /** What the dispatcher reads next to the pin, e.g. "At Mugling" or "Estimated, about 40% along this leg". */
  note: string;
  overdue?: boolean;
}

export interface Exchange {
  name: string;
  lat: number;
  lng: number;
  from: DeliveryLeg;
  to: DeliveryLeg;
  /** now: the cargo is at the yard changing trucks. next: the coming truck change. */
  state: "now" | "next";
}

/** Share of the planned hours an in-transit estimate may reach; the last stretch is never guessed. */
const MAX_ESTIMATE = 0.95;

function metres(a: Pt, b: Pt) {
  const cos = Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180);
  return Math.hypot((a[0] - b[0]) * cos, a[1] - b[1]) * 111_320;
}

export function pointAlong(line: Pt[], fraction: number): Pt | null {
  if (!line.length) return null;
  const lengths = line.slice(1).map((p, i) => metres(line[i], p));
  let left = Math.max(0, Math.min(1, fraction)) * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) {
      const t = lengths[i] ? left / lengths[i] : 0;
      return [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t];
    }
    left -= lengths[i];
  }
  return line[line.length - 1];
}

/** The road line one truck drives, built from the plan's steps for that leg. */
export function legLine(plan: RoutePlan, sequence: number): Pt[] {
  const ids = new Set(plan.legs.find((l) => l.sequence === sequence)?.segment_ids ?? []);
  return plan.steps
    .filter((s) => ids.has(s.segment.id))
    .flatMap((s) => (s.reversed ? [...s.segment.geometry].reverse() : s.segment.geometry))
    .map(([lat, lng]) => [lng, lat] as Pt);
}

function place(plan: RoutePlan, legs: DeliveryLeg[], sequence: number, end: "start" | "end") {
  const last = legs[legs.length - 1]?.sequence_number;
  if (end === "start" && sequence === 1 && plan.from_location) return { name: plan.from_location.name, lat: plan.from_location.latitude, lng: plan.from_location.longitude };
  if (end === "end" && sequence === last && plan.to_location) return { name: plan.to_location.name, lat: plan.to_location.latitude, lng: plan.to_location.longitude };
  const t = plan.transfers.find((x) => x.after_leg_sequence === (end === "start" ? sequence - 1 : sequence));
  return t ? { name: t.transfer_point_name ?? t.location_name, lat: t.latitude, lng: t.longitude } : null;
}

/**
 * Where the working truck is and the truck change it is heading for. A phone fix always wins;
 * without one the leg status gives the yard, and a truck on the road is estimated from its
 * departure time and planned hours, never shown as live.
 */
export function haulPicture(
  plan: RoutePlan,
  legsIn: DeliveryLeg[],
  current: DeliveryLeg | undefined,
  gps: Map<string, VehiclePosition>,
  now: number,
): { truck: TruckSpot | null; next: TruckSpot | null; exchange: Exchange | null } {
  if (!current) return { truck: null, next: null, exchange: null };
  const legs = [...legsIn].sort((a, b) => a.sequence_number - b.sequence_number);
  const start = place(plan, legs, current.sequence_number, "start");
  const end = place(plan, legs, current.sequence_number, "end");
  const fix = (leg: DeliveryLeg): TruckSpot | null => {
    const p = leg.vehicle_id ? gps.get(leg.vehicle_id) : undefined;
    return p ? { leg, lat: p.lat, lng: p.lng, source: "gps", note: "Phone location" } : null;
  };

  let truck = fix(current);
  if (!truck) {
    if ((current.status === "pending" || current.status === "loading") && start) {
      truck = { leg: current, ...start, source: "status", note: `${current.status === "loading" ? "Loading at" : "Waiting at"} ${start.name}` };
    } else if (current.status !== "in_transit" && end) {
      truck = { leg: current, ...end, source: "status", note: `At ${end.name}` };
    } else {
      const startedAt = current.started_at ? Date.parse(current.started_at) : NaN;
      const hoursOut = Number.isFinite(startedAt) ? Math.max(0, (now - startedAt) / 3_600_000) : null;
      const raw = hoursOut != null && current.estimated_hours > 0 ? hoursOut / current.estimated_hours : 0;
      const share = Math.min(MAX_ESTIMATE, raw);
      const at = pointAlong(legLine(plan, current.sequence_number), share);
      const note =
        raw > 1 && hoursOut != null
          ? `Overdue: ${Math.round(hoursOut)} h on the road, planned ${Math.round(current.estimated_hours * 10) / 10} h`
          : `Estimated, about ${Math.round(share * 100)}% along this leg`;
      if (at) truck = { leg: current, lng: at[0], lat: at[1], source: "estimate", note, overdue: raw > 1 };
    }
  }

  const following = legs.find((l) => l.sequence_number === current.sequence_number + 1);
  if (!following || !end) return { truck, next: null, exchange: null };
  const state = current.status === "arrived" || current.status === "transferred" ? "now" : "next";
  const next = fix(following) ?? { leg: following, lat: end.lat, lng: end.lng, source: "planned" as const, note: `Due at ${end.name} for the truck change` };
  return { truck, next, exchange: { name: end.name, lat: end.lat, lng: end.lng, from: current, to: following, state } };
}
