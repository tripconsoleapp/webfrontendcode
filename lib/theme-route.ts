import type { DestinationStop } from "@/components/trips/itinerary-stop-card";
import { haversineDistanceKm } from "./discovery/geo";
import type { ThemeSuggestion } from "./trip-themes";

export function suggestionToStop(s: ThemeSuggestion): DestinationStop {
  const d = s.destination;
  return { id: d.id, name: d.name, district: d.district, x: 0, y: 0, lat: d.lat, lng: d.lng, nights: s.nights, overnight: true };
}

/** Nearest next place first, starting from `from` (where the route ends). */
export function inRouteOrder(list: ThemeSuggestion[], from: { lat: number; lng: number } | null): ThemeSuggestion[] {
  if (!from || !Number.isFinite(from.lat) || !Number.isFinite(from.lng)) return list;
  const left = [...list];
  const ordered: ThemeSuggestion[] = [];
  let here = from;
  while (left.length > 0) {
    let best = 0;
    for (let i = 1; i < left.length; i++) {
      if (haversineDistanceKm(here, left[i].destination) < haversineDistanceKm(here, left[best].destination)) best = i;
    }
    const [next] = left.splice(best, 1);
    ordered.push(next);
    here = next.destination;
  }
  return ordered;
}
