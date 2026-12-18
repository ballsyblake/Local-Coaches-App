/** Pure distance maths. No database here, so it's testable and client-safe. */

const EARTH_RADIUS_KM = 6371;

export type Point = { lat: number; lng: number };

export function distanceKm(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * A lat/lng box that contains every point within `km` of `p`. Cheap to test in
 * SQL against the (lat, lng) index; the exact distance is checked afterwards.
 */
export function boundingBox(p: Point, km: number) {
  const dLat = km / 111.32;
  // Longitude degrees shrink towards the poles. Clamp so the box never
  // inverts near them; Australia is nowhere near, but the maths shouldn't care.
  const dLng = km / (111.32 * Math.max(Math.cos((p.lat * Math.PI) / 180), 0.01));
  return { minLat: p.lat - dLat, maxLat: p.lat + dLat, minLng: p.lng - dLng, maxLng: p.lng + dLng };
}
