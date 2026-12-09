/**
 * Discovery Engine — geographic utilities.
 *
 * Deliberately separate from lib/kerala-locations.ts's `distanceBetween`:
 * that helper returns a rounded, road-factor-adjusted ("* 1.35") pseudo-road
 * estimate for the illustrated-map UI, coupled to `KeralaLocation`'s shape.
 * Discovery needs an honest, undecorated great-circle distance — for
 * nearby-radius filtering, sorting, and duplicate detection — that is never
 * mistaken for a road distance. Everything here is a pure function of plain
 * {lat, lng} points, with no UI or mock-data coupling, so it is independently
 * testable and reusable if the UI layer changes.
 */

export interface GeoPoint {
  lat: number;
  lng: number;
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function isValidCoordinate(point: Partial<GeoPoint> | null | undefined): point is GeoPoint {
  return (
    typeof point?.lat === "number" &&
    typeof point?.lng === "number" &&
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lng) &&
    Math.abs(point.lat) <= 90 &&
    Math.abs(point.lng) <= 180
  );
}

const EARTH_RADIUS_KM = 6371;

/** Great-circle (straight-line) distance between two points, in kilometers.
 *  Never a road distance — callers must label it as straight-line/indicative
 *  wherever it reaches the UI. Throws on invalid coordinates rather than
 *  silently returning a misleading number. */
export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  if (!isValidCoordinate(a) || !isValidCoordinate(b)) {
    throw new Error(`haversineDistanceKm: invalid coordinate(s) ${JSON.stringify({ a, b })}`);
  }
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(Math.min(1, h)));
}

/** Perpendicular (cross-track) distance from a point to the great-circle
 *  path between two other points, in kilometers — used to estimate how far
 *  a place sits off a straight origin→destination line. This is a geometric
 *  approximation of a "detour," not a road-network calculation; label
 *  accordingly wherever it surfaces in the UI. Falls back to the distance to
 *  the nearer endpoint when the origin and destination coincide. */
export function crossTrackDistanceKm(point: GeoPoint, routeStart: GeoPoint, routeEnd: GeoPoint): number {
  const d13 = haversineDistanceKm(routeStart, point) / EARTH_RADIUS_KM;
  const bearing13 = initialBearingRad(routeStart, point);
  const bearing12 = initialBearingRad(routeStart, routeEnd);
  if (haversineDistanceKm(routeStart, routeEnd) < 0.05) {
    return haversineDistanceKm(routeStart, point);
  }
  const crossTrack = Math.asin(Math.sin(d13) * Math.sin(bearing13 - bearing12));
  return Math.abs(crossTrack) * EARTH_RADIUS_KM;
}

function initialBearingRad(a: GeoPoint, b: GeoPoint): number {
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const dLng = toRadians(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return Math.atan2(y, x);
}

/** Distance, along the great-circle path from `routeStart` to `routeEnd`,
 *  to the point where `point` projects onto that path — paired with
 *  `crossTrackDistanceKm` to tell whether a point's nearest spot on the path
 *  actually falls between the two endpoints, not off one end. Returns null
 *  when the path has ~zero length (start and end coincide), since "along"
 *  is meaningless then. Never a road distance — same caveat as
 *  `crossTrackDistanceKm`. */
export function alongTrackDistanceKm(point: GeoPoint, routeStart: GeoPoint, routeEnd: GeoPoint): number | null {
  if (haversineDistanceKm(routeStart, routeEnd) < 0.05) return null;
  const d13 = haversineDistanceKm(routeStart, point) / EARTH_RADIUS_KM;
  const xt = crossTrackDistanceKm(point, routeStart, routeEnd) / EARTH_RADIUS_KM;
  const ratio = Math.min(1, Math.cos(d13) / Math.cos(xt));
  return Math.acos(ratio) * EARTH_RADIUS_KM;
}

/** Shortest distance from `point` to the line SEGMENT (not infinite line)
 *  between `segStart` and `segEnd`, plus how far along that segment the
 *  nearest spot is. Falls back to distance-to-nearest-endpoint when the
 *  point's projection would fall outside the segment. */
function pointToSegmentKm(point: GeoPoint, segStart: GeoPoint, segEnd: GeoPoint): { distanceKm: number; alongKm: number } {
  const segLengthKm = haversineDistanceKm(segStart, segEnd);
  if (segLengthKm < 0.001) return { distanceKm: haversineDistanceKm(point, segStart), alongKm: 0 };
  const along = alongTrackDistanceKm(point, segStart, segEnd) ?? 0;
  if (along > segLengthKm) return { distanceKm: haversineDistanceKm(point, segEnd), alongKm: segLengthKm };
  return { distanceKm: Math.abs(crossTrackDistanceKm(point, segStart, segEnd)), alongKm: along };
}

export interface RouteCorridorMatch<T> {
  item: T;
  /** Shortest distance from the item to the route geometry it was matched
   *  against — straight-line/geometric regardless of whether that geometry
   *  was a 2-point chord or a real road polyline; never a road distance. */
  distanceFromRouteKm: number;
  /** Cumulative distance from the route's start to the item's nearest point
   *  on the route — lets results be ordered in journey order. */
  alongRouteKm: number;
}

/** Finds every item within `corridorWidthKm` of a route's geometry —
 *  `routeGeometry` may be the 2-point straight chord between an origin and
 *  destination, or a real multi-point road polyline (e.g. from
 *  lib/routing.ts's getRoadLeg): this function doesn't know or care which,
 *  so it never needs to change when the geometry source does. Items with
 *  invalid coordinates are silently excluded. Results are sorted by
 *  `alongRouteKm` ascending (origin-to-destination order), not by distance. */
export function findItemsNearRoute<T extends WithCoordinates>(
  routeGeometry: GeoPoint[],
  items: T[],
  corridorWidthKm: number
): RouteCorridorMatch<T>[] {
  if (routeGeometry.length < 2) return [];
  const results: RouteCorridorMatch<T>[] = [];
  for (const item of items) {
    if (!isValidCoordinate(item)) continue;
    let best: { distanceKm: number; alongKm: number } | null = null;
    let cumulativeKm = 0;
    for (let i = 0; i < routeGeometry.length - 1; i++) {
      const segStart = routeGeometry[i];
      const segEnd = routeGeometry[i + 1];
      const { distanceKm, alongKm } = pointToSegmentKm(item, segStart, segEnd);
      if (!best || distanceKm < best.distanceKm) {
        best = { distanceKm, alongKm: cumulativeKm + alongKm };
      }
      cumulativeKm += haversineDistanceKm(segStart, segEnd);
    }
    if (best && best.distanceKm <= corridorWidthKm) {
      results.push({
        item,
        distanceFromRouteKm: Math.round(best.distanceKm * 100) / 100,
        alongRouteKm: Math.round(best.alongKm * 10) / 10,
      });
    }
  }
  return results.sort((a, b) => a.alongRouteKm - b.alongRouteKm);
}

export interface WithCoordinates {
  lat: number;
  lng: number;
}

/** Filters items to those within `radiusKm` straight-line distance of
 *  `center`, attaching the computed `distanceKm` to each. Items with invalid
 *  coordinates are silently excluded (never shown with a fabricated
 *  distance) rather than thrown — callers auditing data quality should check
 *  `isValidCoordinate` directly if they need to know which were dropped. */
export function findNearbyWithinRadius<T extends WithCoordinates>(
  center: GeoPoint,
  items: T[],
  radiusKm: number
): (T & { distanceKm: number })[] {
  return items
    .filter((item) => isValidCoordinate(item))
    .map((item) => ({ ...item, distanceKm: haversineDistanceKm(center, item) }))
    .filter((item) => item.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/** Sorts items by straight-line distance from `center`, nearest first.
 *  Items with invalid coordinates sort last and carry `distanceKm: null`
 *  instead of a fabricated number. */
export function sortByDistanceFrom<T extends WithCoordinates>(
  center: GeoPoint,
  items: T[]
): (T & { distanceKm: number | null })[] {
  return items
    .map((item) => ({
      ...item,
      distanceKm: isValidCoordinate(item) ? haversineDistanceKm(center, item) : null,
    }))
    .sort((a, b) => {
      if (a.distanceKm === null && b.distanceKm === null) return 0;
      if (a.distanceKm === null) return 1;
      if (b.distanceKm === null) return -1;
      return a.distanceKm - b.distanceKm;
    });
}

export interface DuplicateGroup<T> {
  items: T[];
  distanceMetersBetweenFirstTwo: number;
}

/** Groups items whose coordinates sit within `thresholdMeters` of each other
 *  — a proximity-based duplicate-record detector. This flags *candidates*
 *  for manual review; it does not delete or merge anything itself, since two
 *  genuinely distinct places (e.g. a temple and its adjacent car park) can
 *  legitimately sit a few meters apart. */
export function detectDuplicatesByProximity<T extends WithCoordinates & { id: string }>(
  items: T[],
  thresholdMeters = 150
): DuplicateGroup<T>[] {
  const valid = items.filter((item) => isValidCoordinate(item));
  const visited = new Set<string>();
  const groups: DuplicateGroup<T>[] = [];

  for (let i = 0; i < valid.length; i++) {
    const a = valid[i];
    if (visited.has(a.id)) continue;
    const cluster: T[] = [a];
    for (let j = i + 1; j < valid.length; j++) {
      const b = valid[j];
      if (visited.has(b.id)) continue;
      const distanceM = haversineDistanceKm(a, b) * 1000;
      if (distanceM <= thresholdMeters) {
        cluster.push(b);
        visited.add(b.id);
      }
    }
    if (cluster.length > 1) {
      visited.add(a.id);
      groups.push({
        items: cluster,
        distanceMetersBetweenFirstTwo: haversineDistanceKm(cluster[0], cluster[1]) * 1000,
      });
    }
  }
  return groups;
}
