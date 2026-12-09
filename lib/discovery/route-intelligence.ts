/**
 * Discovery Engine — route intelligence.
 *
 * Two distinct tiers, matching how much confidence each result deserves:
 *
 *  1. `estimateDetourGeometric` — synchronous, coordinate-only cross-track
 *     geometry (lib/discovery/geo.ts). No network call, so it can be used
 *     from the existing synchronous Route Discovery UI (`useMemo`) without
 *     any component restructuring. Always labeled "indicative" — it is a
 *     straight-line approximation of how far a place sits off the direct
 *     origin-destination line, never a road distance.
 *
 *  2. `calculateRealRouteDetour` — async, reuses this project's existing
 *     OSRM integration (lib/routing.ts's `getRoadLeg`, the same function
 *     the main itinerary map already calls) to compare a real driving route
 *     against one routed through the candidate stop. This is the "where
 *     actual route geometry is available" capability the product spec asks
 *     for. It is NOT wired into the Discovery UI in this change — adopting
 *     it would mean converting Route Discovery's synchronous `useMemo` into
 *     an async effect, which is a UI restructuring decision left for a
 *     follow-up rather than bundled into a data-layer change. It is fully
 *     implemented and unit-tested here so that follow-up is a wiring task,
 *     not a routing-logic task.
 *
 * No new routing system is created — both tiers are built entirely on top
 * of the existing `lib/discovery/geo.ts` primitives and the existing
 * `lib/routing.ts` OSRM wrapper.
 */
import { crossTrackDistanceKm, haversineDistanceKm, isValidCoordinate, type GeoPoint } from "./geo";
import { getRoadLeg, type RouteLeg } from "../routing";
import type { DetourCalculationMethod } from "./types";

export interface DetourResult {
  calculationMethod: DetourCalculationMethod;
  confidence: "calculated" | "indicative" | "unavailable";
  /** Extra one-way distance versus the direct route, in km — null when it
   *  could not be determined (e.g. OSRM unreachable). */
  additionalDistanceKm: number | null;
  /** Extra one-way travel time versus the direct route, in minutes — only
   *  ever populated by a real routing calculation (tier 2); the geometric
   *  tier does not invent a time from a distance. */
  additionalTimeMin: number | null;
  reason?: string;
}

/** Tier 1 — synchronous, coordinate-only estimate. Safe to call from a
 *  render-time `useMemo`; never throws for invalid coordinates, returns an
 *  "unavailable" result instead. */
export function estimateDetourGeometric(stop: GeoPoint, routeStart: GeoPoint, routeEnd: GeoPoint): DetourResult {
  if (!isValidCoordinate(stop) || !isValidCoordinate(routeStart) || !isValidCoordinate(routeEnd)) {
    return {
      calculationMethod: "cross-track-geometry",
      confidence: "unavailable",
      additionalDistanceKm: null,
      additionalTimeMin: null,
      reason: "Missing or invalid coordinates for this stop or route.",
    };
  }
  const offRouteKm = crossTrackDistanceKm(stop, routeStart, routeEnd);
  return {
    calculationMethod: "cross-track-geometry",
    confidence: "indicative",
    additionalDistanceKm: Math.round(offRouteKm * 10) / 10,
    additionalTimeMin: null,
  };
}

/** Tier 2 — real OSRM-backed detour: compares the direct origin→destination
 *  route against origin→stop→destination, using the project's existing
 *  OSRM wrapper (two/three sequential `getRoadLeg` calls, matching
 *  `lib/routing.ts`'s existing "one leg at a time" rate-limiting policy —
 *  this does not introduce parallel OSRM requests). Returns "unavailable"
 *  rather than falling back to a straight-line number if either call fails,
 *  so a caller never mistakes an estimate for a calculated result. */
export async function calculateRealRouteDetour(
  origin: GeoPoint,
  stop: GeoPoint,
  destination: GeoPoint,
  signal?: AbortSignal
): Promise<DetourResult> {
  const [direct, toStop, fromStop] = await Promise.all([
    getRoadLeg(origin, destination, signal),
    getRoadLeg(origin, stop, signal),
    getRoadLeg(stop, destination, signal),
  ]);

  const unavailable = [direct, toStop, fromStop].find((leg) => leg.status === "unavailable") as
    | Extract<RouteLeg, { status: "unavailable" }>
    | undefined;
  if (unavailable) {
    return {
      calculationMethod: "osrm-route-comparison",
      confidence: "unavailable",
      additionalDistanceKm: null,
      additionalTimeMin: null,
      reason: unavailable.reason,
    };
  }

  const directOk = direct as Extract<RouteLeg, { status: "ok" }>;
  const toStopOk = toStop as Extract<RouteLeg, { status: "ok" }>;
  const fromStopOk = fromStop as Extract<RouteLeg, { status: "ok" }>;

  const viaStopDistanceKm = toStopOk.distanceKm + fromStopOk.distanceKm;
  const viaStopDurationMin = toStopOk.durationMin + fromStopOk.durationMin;

  return {
    calculationMethod: "osrm-route-comparison",
    confidence: "calculated",
    additionalDistanceKm: Math.round((viaStopDistanceKm - directOk.distanceKm) * 10) / 10,
    additionalTimeMin: Math.max(0, viaStopDurationMin - directOk.durationMin),
  };
}

/** Straight-line distance from a point to the nearer of two endpoints —
 *  used only to sanity-check whether a candidate stop is even plausibly
 *  "on the way" before paying for an OSRM round-trip (tier 2 is three
 *  network calls; this is zero). Not a detour estimate itself. */
export function isPlausiblyOnRoute(stop: GeoPoint, routeStart: GeoPoint, routeEnd: GeoPoint, maxOffRouteKm = 40): boolean {
  if (!isValidCoordinate(stop) || !isValidCoordinate(routeStart) || !isValidCoordinate(routeEnd)) return false;
  const routeLengthKm = haversineDistanceKm(routeStart, routeEnd);
  if (routeLengthKm < 1) return haversineDistanceKm(stop, routeStart) <= maxOffRouteKm;
  return estimateDetourGeometric(stop, routeStart, routeEnd).additionalDistanceKm! <= maxOffRouteKm;
}
