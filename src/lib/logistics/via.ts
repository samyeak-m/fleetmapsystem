import type { LatLng } from "@/types";

export const MAX_VIA = 8;

function km(a: LatLng, b: LatLng) {
  const cos = Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  return Math.hypot((a.lng - b.lng) * cos, a.lat - b.lat) * 111.32;
}

/** Slots a new pass-through point where it adds the least detour, so clicks in any order give a sensible route. */
export function insertVia(origin: LatLng, via: LatLng[], destination: LatLng, p: LatLng): LatLng[] {
  const stops = [origin, ...via, destination];
  let best = 0;
  let bestCost = Infinity;
  for (let i = 0; i < stops.length - 1; i++) {
    const cost = km(stops[i], p) + km(p, stops[i + 1]) - km(stops[i], stops[i + 1]);
    if (cost < bestCost) {
      bestCost = cost;
      best = i;
    }
  }
  return [...via.slice(0, best), p, ...via.slice(best)];
}
