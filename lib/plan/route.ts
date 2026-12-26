/**
 * Route estimation for the /plan cart (Phase 1).
 *
 * Everything here is a labelled ESTIMATE, not a real routing-service
 * result: straight-line (haversine) distance scaled by a fixed road
 * factor, and drive time from a fixed average speed. Callers must label
 * any number derived from this file as an estimate on screen — see
 * AGENTS.md's "never imply an estimate is confirmed" rule.
 */

import type { Place, TripType } from "./types";

const EARTH_RADIUS_KM = 6371;
/** Real Kerala roads are never a straight line — this multiplier turns
 *  straight-line distance into a rough road-distance estimate. */
const ROAD_DISTANCE_FACTOR = 1.35;
/** Average effective speed assumed for a mixed highway/ghat-road trip. */
const AVG_SPEED_KMH = 45;
/** Assumed usable hours in a touring day (visiting + driving combined). */
const HOURS_PER_DAY = 9;

export interface LatLng {
  lat: number;
  lng: number;
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export interface RoadEstimate {
  distanceKm: number;
  driveHours: number;
}

export function estimateRoadLeg(a: LatLng, b: LatLng): RoadEstimate {
  const distanceKm = haversineKm(a, b) * ROAD_DISTANCE_FACTOR;
  return { distanceKm, driveHours: distanceKm / AVG_SPEED_KMH };
}

/**
 * Orders places by simple nearest-neighbour, starting from `start` when
 * given (e.g. a geocoded start location), otherwise from the northernmost
 * place in the list. This is a rough ordering, not an optimal route.
 */
export function orderPlacesNearestNeighbor(
  places: Place[],
  start?: LatLng | null
): Place[] {
  if (places.length === 0) return [];
  const remaining = [...places];

  let current: LatLng;
  if (start) {
    current = start;
  } else {
    current = remaining.reduce((north, p) => (p.lat > north.lat ? p : north));
  }

  const ordered: Place[] = [];
  while (remaining.length > 0) {
    let bestIndex = 0;
    let bestDistance = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineKm(current, remaining[i]);
      if (d < bestDistance) {
        bestDistance = d;
        bestIndex = i;
      }
    }
    const [next] = remaining.splice(bestIndex, 1);
    ordered.push(next);
    current = next;
  }
  return ordered;
}

export interface OrderedLeg {
  from: Place;
  to: Place;
  distanceKm: number;
  driveHours: number;
}

export function legsFor(ordered: Place[]): OrderedLeg[] {
  const legs: OrderedLeg[] = [];
  for (let i = 0; i < ordered.length - 1; i++) {
    const { distanceKm, driveHours } = estimateRoadLeg(ordered[i], ordered[i + 1]);
    legs.push({ from: ordered[i], to: ordered[i + 1], distanceKm, driveHours });
  }
  return legs;
}

/** ceil((sum of visitHours + total drive hours) / 9) */
export function daysNeeded(places: Place[], legs: OrderedLeg[]): number {
  if (places.length === 0) return 0;
  const visitHours = places.reduce((sum, p) => sum + p.visitHours, 0);
  const driveHours = legs.reduce((sum, l) => sum + l.driveHours, 0);
  return Math.max(1, Math.ceil((visitHours + driveHours) / HOURS_PER_DAY));
}

/** School/college trips get a tighter daily driving cap than other trip types. */
export function dailyDrivingCapHours(tripType: TripType | null): number {
  return tripType === "school" || tripType === "college" ? 5 : 6;
}

export type FarLeg = OrderedLeg;

/** Legs whose estimated drive time alone exceeds the trip type's daily cap. */
export function findFarLegs(legs: OrderedLeg[], tripType: TripType | null): FarLeg[] {
  const cap = dailyDrivingCapHours(tripType);
  return legs.filter((leg) => leg.driveHours > cap);
}
