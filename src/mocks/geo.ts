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

type RoadRoute = { geometry: GeoJSON.LineString; distanceKm: number; source: string };
const routeCache = new Map<string, RoadRoute>();

/** ponytail: OSRM public demo server for the dev preview only (no SLA, light use). The real
 *  Valhalla adapter replaces this; the UI consumes the same shape. */
export async function routeOnRoads(origin: LatLng, destination: LatLng): Promise<RoadRoute> {
  const key = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`;
  const hit = routeCache.get(key);
  if (hit) return hit;
  try {
    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${key}?overview=full&geometries=geojson`,
      { signal: AbortSignal.timeout(5000) },
    );
    const j = await res.json();
    if (j.code === "Ok") {
      const r: RoadRoute = {
        geometry: j.routes[0].geometry,
        distanceKm: Math.round(j.routes[0].distance / 100) / 10,
        source: "OpenStreetMap road routing (dev preview)",
      };
      routeCache.set(key, r);
      return r;
    }
  } catch {
    // network or timeout: fall through to the approximate line
  }
  return { ...bowedLine(origin, destination), source: "Approximate line, routing unavailable" };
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
