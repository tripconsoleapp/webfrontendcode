/**
 * Phase 2: persists the Destinations step against the real backend
 * (POST/PATCH/DELETE/reorder /trips/:tripId/destinations) — see
 * backend/src/trips/dto/trip-destination.dto.ts and trips.service.ts for the
 * exact contract this maps onto.
 *
 * Only wired up when a real backendTripId exists (Start-from-Scratch trips —
 * see lib/trip-api.ts and trip-basics-form.tsx). Template/Pilgrimage/Join
 * Scheduled Trip drafts never have one, so this module is never invoked for
 * them and their behavior is unchanged.
 */

import { DISCOVERY_DESTINATIONS } from "@/lib/discovery-data";
import type { ApiFetchOptions } from "@/lib/api-client";
import type { DestinationStop } from "@/components/trips/itinerary-stop-card";
import { findCanonicalDestinationByName } from "@/lib/destination-resolution";

type AuthedFetch = <T>(path: string, options?: ApiFetchOptions) => Promise<T>;

export interface BackendDestination {
  id: string;
  tripId: string;
  orderIndex: number;
  locationName: string;
  lat: number | null;
  lng: number | null;
  stayDurationHours: number | null;
  arrivalDay: number | null;
  notes: string | null;
  placeId: string | null;
  [key: string]: unknown;
}

/** A hydrated backend row is matched back to its catalog entry by name (not
 *  id — the backend never stores this app's frontend ids, only the display
 *  name/lat/lng — see toCreateDestinationDto below) to recover district/x/y
 *  for the illustrated map. lat/lng come from the backend record itself,
 *  not the catalog. Alias-aware (e.g. a row saved as "Alappuzha" still
 *  matches the "alleppey" catalog entry) via lib/destination-resolution.ts,
 *  so a resumed trip doesn't lose the id resolution it had before reload. */
function findCatalogLocationByName(name: string) {
  const canonical = findCanonicalDestinationByName(name);
  if (canonical) return canonical;
  // Places added from Discovery or a theme (Varkala, Vagamon, Thekkady…)
  // aren't in KERALA_LOCATIONS, but their hotels, restaurants and
  // activities are filed under the Discovery id, so map back to it rather
  // than to the backend row id, which no catalog knows.
  const key = name.trim().toLowerCase();
  const discovery = DISCOVERY_DESTINATIONS.find((d) => d.name.toLowerCase() === key);
  return discovery ? { id: discovery.id, district: discovery.district, x: 0, y: 0, lat: discovery.lat, lng: discovery.lng } : undefined;
}

/** CreateTripDestinationDto has no `nights` field — only `stayDurationHours`.
 *  nights * 24 is the documented, reversible mapping used in both
 *  directions; @Min(1) on the backend means a day-visit (nights === 0) omits
 *  the field entirely rather than sending 0. */
function toCreateDestinationDto(stop: DestinationStop) {
  return {
    locationName: stop.name,
    lat: stop.lat,
    lng: stop.lng,
    ...(stop.nights > 0 ? { stayDurationHours: stop.nights * 24 } : {}),
  };
}

/** Unlike create, an update can be downgrading an existing overnight stop to
 *  a day visit — omitting the field here (like create does) would leave the
 *  backend's previously-stored value in place. `stayDurationHours` is
 *  documented as `number | null` on the backend row (see
 *  BackendDestination), so explicitly sending `null` to clear it is a valid
 *  value under the existing contract, not an invented one — it's distinct
 *  from sending `0`, which would still fail the backend's `@Min(1)`. */
function toUpdateDestinationDto(stop: DestinationStop) {
  return {
    locationName: stop.name,
    lat: stop.lat,
    lng: stop.lng,
    stayDurationHours: stop.nights > 0 ? stop.nights * 24 : null,
  };
}

export function backendDestinationToStop(row: BackendDestination): DestinationStop {
  const catalogMatch = findCatalogLocationByName(row.locationName);
  const nights = row.stayDurationHours ? Math.round(row.stayDurationHours / 24) : 0;
  return {
    id: catalogMatch?.id ?? row.id,
    name: row.locationName,
    district: catalogMatch?.district ?? "",
    x: catalogMatch?.x ?? 0,
    y: catalogMatch?.y ?? 0,
    lat: row.lat ?? catalogMatch?.lat ?? 0,
    lng: row.lng ?? catalogMatch?.lng ?? 0,
    nights,
    overnight: nights > 0,
    backendId: row.id,
  };
}

export async function listDestinations(tripId: string, authedFetch: AuthedFetch) {
  return authedFetch<BackendDestination[]>(`/trips/${tripId}/destinations`);
}

export async function createDestination(
  tripId: string,
  stop: DestinationStop,
  authedFetch: AuthedFetch
) {
  return authedFetch<BackendDestination>(`/trips/${tripId}/destinations`, {
    method: "POST",
    body: toCreateDestinationDto(stop),
  });
}

export async function updateDestination(
  tripId: string,
  destId: string,
  stop: DestinationStop,
  authedFetch: AuthedFetch
) {
  return authedFetch<BackendDestination>(`/trips/${tripId}/destinations/${destId}`, {
    method: "PATCH",
    body: toUpdateDestinationDto(stop),
  });
}

export async function deleteDestination(tripId: string, destId: string, authedFetch: AuthedFetch) {
  return authedFetch<{ success: boolean }>(`/trips/${tripId}/destinations/${destId}`, {
    method: "DELETE",
  });
}

export async function reorderDestinations(
  tripId: string,
  orderedBackendIds: string[],
  authedFetch: AuthedFetch
) {
  return authedFetch<BackendDestination[]>(`/trips/${tripId}/destinations/reorder`, {
    method: "PATCH",
    body: {
      destinations: orderedBackendIds.map((id, orderIndex) => ({ id, orderIndex })),
    },
  });
}
