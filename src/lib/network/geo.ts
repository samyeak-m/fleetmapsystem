export type LatLng = [number, number];

const R_EARTH_KM = 6371;

const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in km between two [lat, lng] points. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R_EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Length of a polyline in km. */
export function polylineLengthKm(points: LatLng[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) total += haversineKm(points[i - 1], points[i]);
  return total;
}

/** Point at a given fraction (0..1) along a polyline. */
export function pointAlongPolyline(points: LatLng[], fraction: number): LatLng {
  if (points.length === 0) return [0, 0];
  if (points.length === 1) return points[0];
  const clamped = Math.max(0, Math.min(1, fraction));
  const total = polylineLengthKm(points);
  if (total === 0) return points[0];
  let target = total * clamped;
  for (let i = 1; i < points.length; i += 1) {
    const seg = haversineKm(points[i - 1], points[i]);
    if (target <= seg) {
      const t = seg === 0 ? 0 : target / seg;
      return [
        points[i - 1][0] + (points[i][0] - points[i - 1][0]) * t,
        points[i - 1][1] + (points[i][1] - points[i - 1][1]) * t,
      ];
    }
    target -= seg;
  }
  return points[points.length - 1];
}

/** Nearest point on a polyline to a probe point, with its distance in km. */
export function nearestOnPolyline(
  points: LatLng[],
  probe: LatLng,
): { point: LatLng; distanceKm: number; index: number } {
  let best = { point: points[0] ?? probe, distanceKm: Number.POSITIVE_INFINITY, index: 0 };
  points.forEach((p, i) => {
    const d = haversineKm(p, probe);
    if (d < best.distanceKm) best = { point: p, distanceKm: d, index: i };
  });
  return best;
}

export function formatKm(km: number): string {
  return `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

export function formatHours(hours: number): string {
  if (!Number.isFinite(hours)) return '-';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function formatNpr(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return '-';
  return `NPR ${Math.round(amount).toLocaleString('en-IN')}`;
}
