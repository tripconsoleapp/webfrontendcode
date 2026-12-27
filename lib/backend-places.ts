/**
 * Which backend places hold the listings for a planner stop.
 *
 * Backend operators are filed under a town ("Kochi", "Munnar"). A stop is
 * often a spot in or near one, picked from the map or the search ("Fort
 * Kochi", "Vypeen Beach", "Echo Point"), with an id no catalog knows. Its
 * own town comes first when it is one; then the nearest towns, by the
 * stop's coordinates, for the caller to try in turn.
 */
import { DISCOVERY_DESTINATIONS } from "./discovery-data";
import { haversineDistanceKm, isValidCoordinate } from "./discovery/geo";
import { KERALA_LOCATIONS } from "./kerala-locations";
import { PILGRIMAGE_DESTINATIONS } from "./pilgrimage-destinations";

/** Farther than this, straight line, a town no longer serves the stop. */
export const NEARBY_KM = 30;
const MAX_NEARBY_PLACES = 4;

export interface BackendPlace {
  name: string;
  /** What the backend may call it; a few places go by two names. */
  searchNames: string[];
  /** Straight-line km from the stop; 0 when the stop is this place. */
  distanceKm: number;
}

const PLACE_ALIASES: Record<string, string[]> = {
  alleppey: ["Alleppey", "Alappuzha"],
  "disc-thiruvananthapuram": ["Thiruvananthapuram", "Trivandrum"],
};

interface Town {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

const TOWNS: Town[] = [
  ...KERALA_LOCATIONS,
  ...DISCOVERY_DESTINATIONS,
  // A shrine's id is its bare town name; its name is the temple's.
  ...PILGRIMAGE_DESTINATIONS.map((p) => ({ ...p, name: p.id[0].toUpperCase() + p.id.slice(1) })),
].filter((town, i, all) => all.findIndex((t) => t.name === town.name) === i);

const toPlace = (town: Town, distanceKm: number): BackendPlace => ({
  name: town.name,
  searchNames: PLACE_ALIASES[town.id] ?? [town.name],
  distanceKm,
});

/** Places to search for this stop's listings, best first. */
export function backendPlacesFor(
  destinationId: string,
  stop?: { lat?: number; lng?: number } | null
): BackendPlace[] {
  const id = destinationId.toLowerCase();
  const source = [...KERALA_LOCATIONS, ...DISCOVERY_DESTINATIONS].find((l) => l.id === id);
  const own = TOWNS.find((t) => t.id === id || (source && t.name === source.name));
  const center = isValidCoordinate(stop) ? stop : own;
  const nearby = center
    ? TOWNS.filter((t) => t !== own)
        .map((t) => toPlace(t, haversineDistanceKm(center, t)))
        .filter((p) => p.distanceKm <= NEARBY_KM)
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, MAX_NEARBY_PLACES)
    : [];
  return own ? [toPlace(own, 0), ...nearby] : nearby;
}
