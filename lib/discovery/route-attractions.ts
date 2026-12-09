/**
 * Discovery Engine — route-based attraction discovery.
 *
 * Answers "what attractions sit near this route?" for an ARBITRARY
 * origin/destination pair — unlike lib/discovery-data.ts's
 * getRouteHighwayStopsBetween, this never depends on betweenIds matching two
 * catalog destination ids, so it works identically whether the route's
 * endpoints are catalog destinations, manually-searched places, or a mix.
 *
 * Two independently-replaceable concerns, deliberately kept apart:
 *  - The ATTRACTION data provider is lib/discovery-data.ts's NEARBY_PLACES —
 *    the existing mock attraction dataset, reused as-is. No new attraction
 *    records, coordinates, or facts are invented here. If that dataset is
 *    too sparse for a given route (see the data-coverage caveat in this
 *    session's final report), this function returns fewer/no results rather
 *    than fabricating anything.
 *  - The ROUTE GEOMETRY provider is lib/routing.ts's existing OSRM
 *    integration (getRoadLeg) — reused, never duplicated. When it succeeds,
 *    the real road polyline is used for the corridor search, which is far
 *    more accurate than a straight chord on a winding road. When it's
 *    unavailable, the corridor search falls back to the 2-point straight
 *    chord, and the result is explicitly labeled "straight-line-corridor" —
 *    never presented as if it were based on the real road.
 *
 * Either provider could be swapped independently later (a real Places API
 * for attractions, a different routing backend) without touching the other,
 * or this file's corridor-matching logic (lib/discovery/geo.ts's
 * findItemsNearRoute, which only knows about plain coordinates).
 */
import { NEARBY_PLACES, type NearbyPlace } from "../discovery-data";
import { findItemsNearRoute, haversineDistanceKm, isValidCoordinate, type GeoPoint } from "./geo";
import { getRoadLeg } from "../routing";

export type CorridorCalculationMethod = "road-geometry-corridor" | "straight-line-corridor";

export interface RouteAttractionMatch {
  place: NearbyPlace;
  /** Geometric distance from the place to the route corridor — never a
   *  road distance, regardless of calculationMethod. */
  distanceFromRouteKm: number;
  /** Cumulative distance from the origin to the place's nearest point on
   *  the route — for ordering results in journey order. */
  alongRouteKm: number;
  calculationMethod: CorridorCalculationMethod;
}

export interface DiscoverAttractionsOptions {
  /** Maximum geometric distance from the route corridor, in km. */
  corridorWidthKm?: number;
  /** Maximum number of results returned. */
  maxResults?: number;
  /** Place ids to exclude outright — e.g. attractions already in the trip,
   *  or already shown as a curated suggestion for this same leg. */
  excludeIds?: Set<string>;
  signal?: AbortSignal;
}

export interface DiscoverAttractionsResult {
  matches: RouteAttractionMatch[];
  /** Whether a real road polyline was available for this search (true) or
   *  it fell back to the straight-line chord (false) — surfaced so a caller
   *  can report this honestly rather than assuming the best case. */
  usedRoadGeometry: boolean;
}

const DEFAULT_CORRIDOR_WIDTH_KM = 5;
const DEFAULT_MAX_RESULTS = 6;
/** A place within this distance of an endpoint is treated as "being that
 *  endpoint," not a distinct discovery — avoids a destination's own
 *  coordinates surfacing as a suggestion along its own route. */
const ENDPOINT_COINCIDENCE_KM = 0.3;
/** Two matches whose route-geometry nearest-points are this close are
 *  almost certainly the same real-world place (or two names for one
 *  location) — only the closer-to-route one is kept. Same threshold
 *  convention as lib/discovery/geo.ts's detectDuplicatesByProximity. */
const DUPLICATE_THRESHOLD_KM = 0.15;

/** Exported (rather than kept module-private) purely so scripts/discovery-
 *  audit.ts can unit-test the dedup rule with synthetic matches, without
 *  depending on NEARBY_PLACES happening to contain a real near-duplicate
 *  pair along some route. */
export function dedupeByProximity(matches: RouteAttractionMatch[]): RouteAttractionMatch[] {
  const kept: RouteAttractionMatch[] = [];
  for (const candidate of matches) {
    const nearExisting = kept.find(
      (k) => haversineDistanceKm(k.place, candidate.place) <= DUPLICATE_THRESHOLD_KM
    );
    if (!nearExisting) {
      kept.push(candidate);
    } else if (candidate.distanceFromRouteKm < nearExisting.distanceFromRouteKm) {
      // Keep whichever of the two near-duplicates is actually closer to the
      // route corridor.
      kept[kept.indexOf(nearExisting)] = candidate;
    }
  }
  return kept;
}

/** Discovers NEARBY_PLACES entries near the straight-line or (when
 *  available) real-road-route corridor between two arbitrary coordinates.
 *  Never throws — invalid origin/destination coordinates simply produce no
 *  matches, since there is nothing honest to search against. */
export async function discoverAttractionsAlongRoute(
  origin: GeoPoint,
  destination: GeoPoint,
  options?: DiscoverAttractionsOptions
): Promise<DiscoverAttractionsResult> {
  const corridorWidthKm = options?.corridorWidthKm ?? DEFAULT_CORRIDOR_WIDTH_KM;
  const maxResults = options?.maxResults ?? DEFAULT_MAX_RESULTS;
  const excludeIds = options?.excludeIds ?? new Set<string>();

  if (!isValidCoordinate(origin) || !isValidCoordinate(destination)) {
    return { matches: [], usedRoadGeometry: false };
  }

  let geometry: GeoPoint[] = [origin, destination];
  let usedRoadGeometry = false;
  const leg = await getRoadLeg(origin, destination, options?.signal);
  if (leg.status === "ok") {
    geometry = leg.coordinates.map(([lat, lng]) => ({ lat, lng }));
    usedRoadGeometry = true;
  }

  const candidates = NEARBY_PLACES.filter((p) => !excludeIds.has(p.id));
  const corridorMatches = findItemsNearRoute(geometry, candidates, corridorWidthKm);

  const notEndpoints = corridorMatches.filter(
    (m) =>
      haversineDistanceKm(m.item, origin) > ENDPOINT_COINCIDENCE_KM &&
      haversineDistanceKm(m.item, destination) > ENDPOINT_COINCIDENCE_KM
  );

  const calculationMethod: CorridorCalculationMethod = usedRoadGeometry
    ? "road-geometry-corridor"
    : "straight-line-corridor";

  const withMethod: RouteAttractionMatch[] = notEndpoints.map((m) => ({
    place: m.item,
    distanceFromRouteKm: m.distanceFromRouteKm,
    alongRouteKm: m.alongRouteKm,
    calculationMethod,
  }));

  return { matches: dedupeByProximity(withMethod).slice(0, maxResults), usedRoadGeometry };
}
