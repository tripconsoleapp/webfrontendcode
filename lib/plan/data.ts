import destinationsJson from "./data/destinations.json";
import placesJson from "./data/places.json";
import staysJson from "./data/stays.json";
import vehiclesJson from "./data/vehicles.json";
import mealsJson from "./data/meals.json";
import activitiesJson from "./data/activities.json";
import type { Activity, Destination, MealRateTable, Place, Stay, Theme, Vehicle } from "./types";

export const DESTINATIONS: Destination[] = destinationsJson as Destination[];
export const PLACES: Place[] = placesJson as Place[];
export const STAYS: Stay[] = staysJson as Stay[];
export const VEHICLES: Vehicle[] = vehiclesJson as Vehicle[];
export const MEAL_RATES: MealRateTable = mealsJson as unknown as MealRateTable;
export const ACTIVITIES: Activity[] = activitiesJson as Activity[];

const destinationById = new Map(DESTINATIONS.map((d) => [d.id, d]));
const placeById = new Map(PLACES.map((p) => [p.id, p]));
const stayById = new Map(STAYS.map((s) => [s.id, s]));
const vehicleById = new Map(VEHICLES.map((v) => [v.id, v]));
const activityById = new Map(ACTIVITIES.map((a) => [a.id, a]));

export function getStay(id: string): Stay | undefined {
  return stayById.get(id);
}

export function staysForDestination(destinationId: string): Stay[] {
  return STAYS.filter((s) => s.destinationId === destinationId);
}

export function getVehicle(id: string): Vehicle | undefined {
  return vehicleById.get(id);
}

export function getActivity(id: string): Activity | undefined {
  return activityById.get(id);
}

export function activitiesForDestinations(destinationIds: string[]): Activity[] {
  const set = new Set(destinationIds);
  return ACTIVITIES.filter((a) => set.has(a.destinationId));
}

export function getDestination(id: string): Destination | undefined {
  return destinationById.get(id);
}

export function getPlace(id: string): Place | undefined {
  return placeById.get(id);
}

export function getPlaces(ids: string[]): Place[] {
  return ids.map((id) => placeById.get(id)).filter((p): p is Place => Boolean(p));
}

export function placesForDestination(destinationId: string): Place[] {
  return PLACES.filter((p) => p.destinationId === destinationId);
}

export function placesByThemes(themes: Theme[]): Place[] {
  if (themes.length === 0) return PLACES;
  return PLACES.filter((p) => p.themes.some((t) => themes.includes(t)));
}

export function searchDestinations(query: string): Destination[] {
  const q = query.trim().toLowerCase();
  if (!q) return DESTINATIONS;
  return DESTINATIONS.filter(
    (d) => d.name.toLowerCase().includes(q) || d.nameMl.includes(q)
  );
}

/** Destinations other than `excludeId`, ordered by how close their first
 *  place is to `near` — used to suggest an overnight stop between two
 *  far-apart cart places. */
export function destinationsNear(
  near: { lat: number; lng: number },
  excludeId: string,
  haversineKm: (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => number
): Destination[] {
  return DESTINATIONS.filter((d) => d.id !== excludeId)
    .map((d) => {
      const first = placesForDestination(d.id)[0];
      const distanceKm = first ? haversineKm(near, first) : Infinity;
      return { d, distanceKm };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .map((x) => x.d);
}
