"use client";

import { useMemo, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/cn";
import { getAllDestinations, getNearbyPlaces, NearbyPlace } from "@/lib/discovery-data";
import { RouteMap } from "@/components/trips/route-map";
import { NearbyPlaceCard } from "./discovery-cards";

interface CenterOption {
  id: string;
  name: string;
  lat: number;
  lng: number;
  fromTrip: boolean;
}

export function NearbyDiscovery({
  tripDestinations,
  centerId,
  onCenterChange,
  addedIds,
  pendingIds,
  onExplore,
  onAdd,
}: {
  tripDestinations: { id: string; name: string; lat: number; lng: number }[];
  /** Fully controlled by the parent so a "Discover nearby" deep-link from
   *  another mode (or the landing page) can re-center this view even after
   *  it has already mounted — see discovery-engine.tsx. */
  centerId: string;
  onCenterChange: (id: string) => void;
  addedIds: Set<string>;
  pendingIds: Set<string>;
  onExplore: (place: NearbyPlace, parentName: string) => void;
  onAdd: (place: NearbyPlace, parentName: string) => void;
}) {
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);

  const options = useMemo<CenterOption[]>(() => {
    const tripOnes: CenterOption[] = tripDestinations.map((d) => ({
      id: d.id,
      name: d.name,
      lat: d.lat,
      lng: d.lng,
      fromTrip: true,
    }));
    const tripIds = new Set(tripOnes.map((o) => o.id));
    const popularOnes: CenterOption[] = getAllDestinations().filter((d) => !tripIds.has(d.id)).map((d) => ({
      id: d.id,
      name: d.name,
      lat: d.lat,
      lng: d.lng,
      fromTrip: false,
    }));
    return [...tripOnes, ...popularOnes];
  }, [tripDestinations]);

  const center = options.find((o) => o.id === centerId) ?? options[0];
  const places = getNearbyPlaces(centerId);

  function handleViewMap(id: string) {
    setHighlightedId((current) => (current === id ? null : id));
    mapRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  const mapStops = center
    ? [
        { id: center.id, name: center.name, district: "Selected destination", x: 0, y: 0, lat: center.lat, lng: center.lng },
        ...places.map((p) => ({ id: p.id, name: p.name, district: p.category, x: 0, y: 0, lat: p.lat, lng: p.lng })),
      ]
    : [];

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-2xl border border-navy/10 bg-white p-5">
        <h2 className="font-heading text-lg font-bold text-navy">What else can I explore here?</h2>
        <p className="mt-1 font-body text-sm text-text-grey">
          Pick a destination to see nearby waterfalls, viewpoints, treks, and local experiences.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => onCenterChange(o.id)}
              aria-pressed={centerId === o.id}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-body text-xs font-semibold transition-colors",
                centerId === o.id
                  ? "border-orange bg-orange text-white"
                  : "border-navy/15 bg-white text-navy hover:border-orange/50"
              )}
            >
              <MapPin size={11} />
              {o.name}
              {o.fromTrip && <span className="opacity-70">&middot; in trip</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[65fr_35fr]">
        <div className="flex flex-col gap-4">
          {places.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-navy/20 px-5 py-8 text-center">
              <p className="font-body text-sm text-text-grey">
                No curated nearby places for {center?.name} yet in this demo dataset &mdash; try Munnar, Thekkady,
                Alleppey, Wayanad, Kovalam, or Kochi.
              </p>
            </div>
          ) : (
            places.map((place) => (
              <NearbyPlaceCard
                key={place.id}
                place={place}
                parentName={center?.name}
                added={addedIds.has(place.id)}
                pending={pendingIds.has(place.id)}
                onExplore={() => onExplore(place, center?.name ?? "")}
                onAdd={() => onAdd(place, center?.name ?? "")}
                onViewMap={() => handleViewMap(place.id)}
                viewMapActive={highlightedId === place.id}
              />
            ))
          )}
        </div>

        <div ref={mapRef} className="h-64 overflow-hidden rounded-2xl lg:h-full lg:min-h-[320px]">
          {mapStops.length > 0 && (
            <RouteMap stops={mapStops} showFitControl selectedId={highlightedId ?? undefined} onSelectStop={setHighlightedId} />
          )}
        </div>
      </div>

      {places.length > 0 && (
        <p className="font-body text-[11px] italic text-text-grey/80">
          Distances, durations, and costs above are indicative demonstration figures, not live or verified data.
        </p>
      )}
    </div>
  );
}
