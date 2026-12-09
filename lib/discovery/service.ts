/**
 * Discovery Engine — service/repository layer.
 *
 * This is the one boundary Discovery UI components should import data
 * through. Every function here is implemented against the mock dataset in
 * lib/discovery-data.ts today, but each signature is written as if it could
 * already be an async API call (several already are `async`, returning a
 * resolved Promise over the mock data) — so swapping a function's body for
 * a real `fetch` later does not change any caller. No endpoint URLs are
 * invented anywhere in this file; only the OSRM integration this project
 * already has (via lib/discovery/route-intelligence.ts) is treated as a
 * real backend call.
 */
import {
  DISCOVERY_DESTINATIONS,
  NEARBY_PLACES,
  DiscoveryDestination,
  NearbyPlace,
  DestinationDiscoveryFilters,
  ScoredDestination,
  getDiscoveryDestinationById,
  getNearbyPlaces,
  getRelatedPlaces as getRelatedPlacesSync,
  getRouteHighwayStopsBetween,
  DISCOVERY_CATEGORIES,
  CuratedItem,
  getPopularDestinations,
  getHiddenGemDestinations,
  getNatureAndAdventureDestinations,
  getHeritageAndCultureDestinations,
  getLocalExperiences,
  getFoodDiscoveryItems,
} from "../discovery-data";
import { scoreDestination } from "./recommendation";
import { findNearbyWithinRadius, type GeoPoint } from "./geo";
import {
  calculateRealRouteDetour,
  estimateDetourGeometric,
  isPlausiblyOnRoute,
  type DetourResult,
} from "./route-intelligence";
import {
  discoverAttractionsAlongRoute as discoverAttractionsAlongRouteImpl,
  type DiscoverAttractionsOptions,
  type DiscoverAttractionsResult,
} from "./route-attractions";

// ---------------------------------------------------------------------
// Destinations
// ---------------------------------------------------------------------

/** Full-catalog destination search/listing. Takes an optional text query
 *  (name/district substring match) — this is the function the UI should
 *  call instead of importing `DISCOVERY_DESTINATIONS` directly. */
export async function searchDestinations(query?: string): Promise<DiscoveryDestination[]> {
  if (!query) return DISCOVERY_DESTINATIONS;
  const q = query.trim().toLowerCase();
  return DISCOVERY_DESTINATIONS.filter(
    (d) => d.name.toLowerCase().includes(q) || d.district.toLowerCase().includes(q)
  );
}

export async function getDestinationDetails(id: string): Promise<DiscoveryDestination | undefined> {
  return getDiscoveryDestinationById(id);
}

// ---------------------------------------------------------------------
// Attractions / nearby places
// ---------------------------------------------------------------------

export async function getNearbyAttractions(destinationId: string): Promise<NearbyPlace[]> {
  return getNearbyPlaces(destinationId);
}

/** Coordinate-driven alternative to `getNearbyAttractions`: finds every
 *  attraction in the dataset within `radiusKm` of an arbitrary point,
 *  regardless of which destination it's nominally filed under. Useful for
 *  a future "search near me" capability that isn't tied to the fixed
 *  12-destination catalog. */
export async function getAttractionsNearPoint(center: GeoPoint, radiusKm: number): Promise<(NearbyPlace & { distanceKm: number })[]> {
  return findNearbyWithinRadius(center, NEARBY_PLACES, radiusKm);
}

export async function getRelatedPlaces(place: NearbyPlace): Promise<NearbyPlace[]> {
  return getRelatedPlacesSync(place);
}

// ---------------------------------------------------------------------
// Route suggestions
// ---------------------------------------------------------------------

/** Curated highway-stop suggestions between two catalog destinations,
 *  synchronous — safe to call from render-time UI code. Detour figures on
 *  each returned stop already reflect whichever calculation tier produced
 *  them (see lib/discovery-data.ts's ROUTE_HIGHWAY_STOPS `calculationMethod`
 *  field). */
export function getRouteSuggestions(originId: string, destinationId: string) {
  return getRouteHighwayStopsBetween(originId, destinationId);
}

/** Real, OSRM-backed detour calculation for an arbitrary candidate stop
 *  between two arbitrary coordinates (not limited to the curated catalog).
 *  Async — a caller adopting this must hold the result in state rather than
 *  compute it inline during render. See route-intelligence.ts's module
 *  comment for why this isn't wired into the synchronous Route Discovery UI
 *  in this change. */
export async function getCalculatedRouteDetour(
  origin: GeoPoint,
  stop: GeoPoint,
  destination: GeoPoint,
  signal?: AbortSignal
): Promise<DetourResult> {
  if (!isPlausiblyOnRoute(stop, origin, destination)) {
    return estimateDetourGeometric(stop, origin, destination);
  }
  return calculateRealRouteDetour(origin, stop, destination, signal);
}

/** Discovers attractions near an arbitrary route (not limited to curated
 *  catalog destination pairs) — the function Route Discovery's UI should
 *  call for a leg whose endpoints may include a manually-searched
 *  destination. Thin wrapper over lib/discovery/route-attractions.ts, kept
 *  here for the same reason every other service.ts function is: a single,
 *  documented UI-to-data boundary. */
export async function discoverAttractionsAlongRoute(
  origin: GeoPoint,
  destination: GeoPoint,
  options?: DiscoverAttractionsOptions
): Promise<DiscoverAttractionsResult> {
  return discoverAttractionsAlongRouteImpl(origin, destination, options);
}

// ---------------------------------------------------------------------
// Curated landing collections
// ---------------------------------------------------------------------

export async function getCuratedCollections(): Promise<{
  popular: DiscoveryDestination[];
  hiddenGems: DiscoveryDestination[];
  natureAndAdventure: DiscoveryDestination[];
  heritageAndCulture: DiscoveryDestination[];
  localExperiences: CuratedItem[];
  foodDiscovery: CuratedItem[];
}> {
  return {
    popular: getPopularDestinations(),
    hiddenGems: getHiddenGemDestinations(),
    natureAndAdventure: getNatureAndAdventureDestinations(),
    heritageAndCulture: getHeritageAndCultureDestinations(),
    localExperiences: getLocalExperiences(),
    foodDiscovery: getFoodDiscoveryItems(),
  };
}

// ---------------------------------------------------------------------
// Recommendations
// ---------------------------------------------------------------------

function categoryLabel(category: string): string {
  return DISCOVERY_CATEGORIES.find((c) => c.id === category)?.label ?? category;
}

/** Generates ranked destination recommendations from traveler filters.
 *  Thin wrapper around lib/discovery/recommendation.ts's pure scoring
 *  function — kept here (rather than calling the pure function directly
 *  from the UI) so the service boundary is the only place that knows how
 *  `DiscoveryDestination`/`DestinationDiscoveryFilters` map onto the scorer's
 *  generic candidate/filter shape. */
export async function generateRecommendations(filters: DestinationDiscoveryFilters): Promise<ScoredDestination[]> {
  const results = DISCOVERY_DESTINATIONS.map((destination) => {
    const meta = scoreDestination(destination, {
      interests: filters.interests,
      categoryLabel,
      days: filters.days,
      budgetPerDay: filters.budgetPerDay,
      companions: filters.companions,
      travelStyle: filters.travelStyle,
      startLocation: filters.startLocationCoords,
    });
    return { destination, score: meta.rankingScore, matchReasons: meta.reasons, meta };
  });
  return results.sort((a, b) => b.score - a.score);
}
