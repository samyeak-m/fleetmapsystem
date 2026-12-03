import type { LatLng } from "@/types";
import { warehouses } from "./data";

/** Demo geodata for the Kathmandu valley. Development fixtures, NOT survey-grade data. */

export const VALLEY_CENTER: LatLng = { lat: 27.6935, lng: 85.321 };

export interface NamedPlace {
  id: string;
  name: string;
  district: string;
  lat: number;
  lng: number;
}

export const destinations: NamedPlace[] = [
  { id: "d1", name: "Site — Jhamsikhel housing", district: "Lalitpur", lat: 27.6758, lng: 85.3085 },
  { id: "d2", name: "Site — Bhaktapur Durbar expansion", district: "Bhaktapur", lat: 27.671, lng: 85.4298 },
  { id: "d3", name: "Site — Budhanilkantha villa", district: "Kathmandu", lat: 27.7786, lng: 85.362 },
  { id: "d4", name: "Site — Godawari resort", district: "Lalitpur", lat: 27.5976, lng: 85.3792 },
  { id: "d5", name: "Site — Koteshwor commercial", district: "Kathmandu", lat: 27.6786, lng: 85.3497 },
];

export const warehousePoints: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: warehouses.map((w) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: [w.lng, w.lat] },
    properties: { id: w.id, name: w.name, district: w.district, kind: "warehouse" },
  })),
};

/** Road segments carrying classification + a condition state, used to colour the map layers. */
export const roadNetwork: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Araniko Highway", classification: "highway", condition: "fair", state: "current" },
      geometry: { type: "LineString", coordinates: [[85.345, 27.6755], [85.39, 27.673], [85.43, 27.671]] },
    },
    {
      type: "Feature",
      properties: { name: "Ring Road", classification: "arterial", condition: "good", state: "current" },
      geometry: {
        type: "LineString",
        coordinates: [[85.3015, 27.7349], [85.345, 27.735], [85.3497, 27.6786], [85.3247, 27.6587], [85.2903, 27.68], [85.2903, 27.72], [85.3015, 27.7349]],
      },
    },
    {
      type: "Feature",
      properties: { name: "Balaju bypass", classification: "arterial", condition: "under_construction", state: "active_closure" },
      geometry: { type: "LineString", coordinates: [[85.3015, 27.7349], [85.305, 27.745], [85.315, 27.75]] },
    },
    {
      type: "Feature",
      properties: { name: "Satdobato–Godawari road", classification: "rural", condition: "landslide", state: "unverified" },
      geometry: { type: "LineString", coordinates: [[85.3247, 27.6587], [85.355, 27.63], [85.3792, 27.5976]] },
    },
    {
      type: "Feature",
      properties: { name: "Chobhar–Dakshinkali road", classification: "rural", condition: "poor", state: "current" },
      geometry: { type: "LineString", coordinates: [[85.2903, 27.6539], [85.28, 27.62], [85.27, 27.59]] },
    },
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

/** ponytail: deterministic demo geometry — a slightly bowed polyline, not a real routed path.
 *  The real Valhalla adapter replaces this; the UI consumes the same shape. */
export function buildRouteGeometry(origin: LatLng, destination: LatLng) {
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
