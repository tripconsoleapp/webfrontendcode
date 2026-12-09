import { KERALA_LOCATIONS } from "./kerala-locations";
import { PILGRIMAGE_DESTINATIONS } from "./pilgrimage-destinations";
import { getHotelsForDestination } from "./mock-hotel-catalog";
import { getRestaurantsForDestination } from "./mock-restaurant-catalog";
import { getActivitiesForDestination } from "./mock-activity-catalog";

export interface DestinationAvailability {
  catalogMatch: boolean;
  catalogId: string | null;
  hotel: boolean;
  restaurant: boolean;
  activity: boolean;
}

/** Matches by exact name string against the fixed Kerala/pilgrimage
 *  catalogs — the same rule lib/destination-api.ts's own (private)
 *  findCatalogLocationByName uses, so this never disagrees with how a
 *  real backend-hydrated destination gets matched back to its catalog
 *  entry today. */
function findCatalogId(name: string): string | null {
  const match = KERALA_LOCATIONS.find((loc) => loc.name === name) ?? PILGRIMAGE_DESTINATIONS.find((loc) => loc.name === name);
  return match?.id ?? null;
}

/**
 * Read-only: does any hotel/restaurant/activity inventory exist for a
 * destination name the Organizer is considering? Built from the exact
 * same three mock catalogs the real Services step already reads
 * (lib/mock-hotel-catalog.ts, lib/mock-restaurant-catalog.ts,
 * lib/mock-activity-catalog.ts) — nothing here is a new source of truth
 * or duplicated data, and none of those files are modified.
 *
 * A name that doesn't match any of the 11 fixed catalog entries (e.g. a
 * freely geocoded map destination) correctly reports every category as
 * unavailable — the same outcome a real Services page would reach today.
 * This never invents inventory and never matches a destination to the
 * wrong catalog entry by anything looser than an exact name match.
 */
export function getDestinationAvailability(name: string): DestinationAvailability {
  const catalogId = findCatalogId(name);
  if (!catalogId) {
    return { catalogMatch: false, catalogId: null, hotel: false, restaurant: false, activity: false };
  }
  return {
    catalogMatch: true,
    catalogId,
    hotel: getHotelsForDestination(catalogId).length > 0,
    restaurant: getRestaurantsForDestination(catalogId).length > 0,
    activity: getActivitiesForDestination(catalogId).length > 0,
  };
}
