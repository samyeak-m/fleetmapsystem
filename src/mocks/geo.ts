import type { LatLng } from "@/types";
import { warehouses } from "./data";
import roadGeometry from "./road-geometry.json";

/** Demo geodata for the Kathmandu valley. Development fixtures, NOT survey-grade data.
 *  Line geometry was snapped to OpenStreetMap roads with the OSRM demo router. */

export const VALLEY_CENTER: LatLng = { lat: 27.6935, lng: 85.321 };

/** District headquarters, used when an order only names its delivery district. */
export const DISTRICT_CENTRES: Record<string, LatLng> = {
  Kathmandu: { lat: 27.7172, lng: 85.324 },
  Lalitpur: { lat: 27.6644, lng: 85.3188 },
  Bhaktapur: { lat: 27.671, lng: 85.4298 },
  Kavrepalanchok: { lat: 27.6325, lng: 85.5219 },
  Nuwakot: { lat: 27.9167, lng: 85.1617 },
  Dhading: { lat: 27.8667, lng: 84.9167 },
};

export const warehousePoints: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: warehouses.map((w) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: [w.lng, w.lat] },
    properties: { id: w.id, name: w.name, district: w.district, kind: "warehouse" },
  })),
};

const line = (name: keyof typeof roadGeometry): GeoJSON.LineString => ({
  type: "LineString",
  coordinates: roadGeometry[name],
});

/** Demo tracking route: Himalaya depot to Jhamsikhel. */
export const trackingRoute = line("tracking");

/** Road segments carrying classification + a condition state, used to colour the map layers. */
export const roadNetwork: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    { type: "Feature", properties: { name: "Araniko Highway", classification: "highway", condition: "fair", state: "current" }, geometry: line("Araniko Highway") },
    { type: "Feature", properties: { name: "Ring Road", classification: "arterial", condition: "good", state: "current" }, geometry: line("Ring Road") },
    { type: "Feature", properties: { name: "Balaju bypass", classification: "arterial", condition: "under_construction", state: "active_closure" }, geometry: line("Balaju bypass") },
    { type: "Feature", properties: { name: "Satdobato–Godawari road", classification: "rural", condition: "landslide", state: "unverified" }, geometry: line("Satdobato–Godawari road") },
    { type: "Feature", properties: { name: "Chobhar–Dakshinkali road", classification: "rural", condition: "poor", state: "current" }, geometry: line("Chobhar–Dakshinkali road") },
  ],
};

function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Offline fallback: a slightly bowed polyline, not a real routed path. */
function bowedLine(origin: LatLng, destination: LatLng) {
  const mid = {
    lat: (origin.lat + destination.lat) / 2 + 0.006,
    lng: (origin.lng + destination.lng) / 2 - 0.004,
  };
  const q1 = { lat: (origin.lat + mid.lat) / 2, lng: (origin.lng + mid.lng) / 2 + 0.003 };
  const q3 = { lat: (mid.lat + destination.lat) / 2, lng: (mid.lng + destination.lng) / 2 - 0.002 };
  const pts: LatLng[] = [origin, q1, mid, q3, destination];
  const coordinates = pts.map((p) => [p.lng, p.lat] as [number, number]);
  const straight = haversineKm(origin, destination);
  // Road factor: valley roads rarely run straight.
  const distanceKm = Math.round(straight * 1.45 * 10) / 10;
  const geometry: GeoJSON.LineString = { type: "LineString", coordinates };
  return { geometry, distanceKm };
}

export type RoadRoute = { geometry: GeoJSON.LineString; distanceKm: number; source: string };
const OSRM_SOURCE = "OpenStreetMap road routing (dev preview)";
const routeCache = new Map<string, RoadRoute[]>();

/** ponytail: OSRM public demo server for the dev preview only (no SLA, light use). The real
 *  Valhalla adapter replaces this; the UI consumes the same shape. */
async function osrm(points: LatLng[]): Promise<RoadRoute[]> {
  const key = points.map((p) => `${p.lng},${p.lat}`).join(";");
  const hit = routeCache.get(key);
  if (hit) return hit;
  try {
    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${key}?overview=full&geometries=geojson${points.length === 2 ? "&alternatives=3" : ""}`,
      { signal: AbortSignal.timeout(5000) },
    );
    const j = await res.json();
    if (j.code === "Ok" && j.routes?.length) {
      const routes: RoadRoute[] = j.routes.map((r: { geometry: GeoJSON.LineString; distance: number }) => ({
        geometry: r.geometry,
        distanceKm: Math.round(r.distance / 100) / 10,
        source: OSRM_SOURCE,
      }));
      routeCache.set(key, routes);
      return routes;
    }
  } catch {
    // network or timeout: fall through to the approximate line
  }
  return [];
}

export async function routeOnRoads(origin: LatLng, destination: LatLng, via: LatLng[] = []): Promise<RoadRoute> {
  const [best] = await osrm([origin, ...via, destination]);
  if (best) return best;
  if (!via.length) return { ...bowedLine(origin, destination), source: "Approximate line, routing unavailable" };
  const pts = [origin, ...via, destination];
  const straight = pts.slice(1).reduce((a, p, i) => a + haversineKm(pts[i], p), 0);
  return {
    geometry: { type: "LineString", coordinates: pts.map((p) => [p.lng, p.lat]) },
    distanceKm: Math.round(straight * 1.45 * 10) / 10,
    source: "Approximate line, routing unavailable",
  };
}

/** A route the planner can offer, and the pass-through point that reproduces it on any router. */
export type RouteOption = { via: LatLng[]; route: RoadRoute };

/** Longest alternative still worth offering, as a multiple of the fastest route. */
const MAX_DETOUR = 1.6;
/** Routes this close in length are treated as the same road. */
const SAME_ROUTE = 0.03;

function farthestFrom(line: number[][], ref: number[][]): LatLng | null {
  let best: { d: number; p: number[] } | null = null;
  for (const p of line) {
    let d = Infinity;
    for (const q of ref) d = Math.min(d, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2);
    if (!best || d > best.d) best = { d, p };
  }
  return best ? { lng: best.p[0], lat: best.p[1] } : null;
}

// ponytail: when the router has no alternative of its own, a point either side of the straight line forces one; a short spur can appear where that point lands off the main road.
export async function routeOptions(origin: LatLng, destination: LatLng): Promise<RouteOption[]> {
  const native = await osrm([origin, destination]);
  if (!native.length) return [{ via: [], route: await routeOnRoads(origin, destination) }];
  const fastest = native[0];
  const candidates = native.slice(1).map((r) => farthestFrom(r.geometry.coordinates, fastest.geometry.coordinates));
  const cos = Math.cos((((origin.lat + destination.lat) / 2) * Math.PI) / 180);
  const dx = (destination.lng - origin.lng) * cos;
  const dy = destination.lat - origin.lat;
  for (const side of [1, -1]) {
    candidates.push({
      lat: (origin.lat + destination.lat) / 2 + side * dx * 0.3,
      lng: (origin.lng + destination.lng) / 2 - (side * dy * 0.3) / cos,
    });
  }
  const options: RouteOption[] = [{ via: [], route: fastest }];
  for (const p of candidates) {
    if (!p || options.length >= 3) continue;
    const [route] = await osrm([origin, p, destination]);
    if (!route || route.distanceKm > fastest.distanceKm * MAX_DETOUR) continue;
    if (options.some((o) => Math.abs(o.route.distanceKm - route.distanceKm) <= o.route.distanceKm * SAME_ROUTE)) continue;
    options.push({ via: [p], route });
  }
  return options;
}

/** Reverse-geocodes a dropped pin with OSM Nominatim (dev preview, light use); coordinates on failure. */
export async function placeName(p: LatLng): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&lat=${p.lat}&lon=${p.lng}`,
      { signal: AbortSignal.timeout(5000) },
    );
    const j = await res.json();
    const parts = String(j.display_name ?? "").split(", ").slice(0, 3);
    if (parts[0]) return parts.join(", ");
  } catch {
    // offline: fall back to coordinates
  }
  return `Pin at ${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`;
}
