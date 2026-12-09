"use client";

import { useMemo, useRef, useState } from "react";
import { Loader2, Route as RouteIcon } from "lucide-react";
import { getNearbyPlaces, getRouteHighwayStopsBetween, NearbyPlace, RouteHighwayStop } from "@/lib/discovery-data";
import { RouteMap } from "@/components/trips/route-map";
import { NearbyPlaceCard, RouteStopCard } from "./discovery-cards";
import { useLiveRouteDetours, type DetourRequest } from "./use-live-route-detours";
import { useRouteAttractionDiscovery, type AttractionDiscoveryRequest } from "./use-route-attraction-discovery";

export interface RouteStopPoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

interface LegSuggestions {
  from: RouteStopPoint;
  to: RouteStopPoint;
  highwayStops: RouteHighwayStop[];
  nearFrom: NearbyPlace[];
  nearTo: NearbyPlace[];
}

export function RouteDiscovery({
  routeStops,
  addedIds,
  addedStopIds,
  pendingIds,
  pendingStopIds,
  onExplorePlace,
  onAddPlace,
  onExploreStop,
  onAddStop,
}: {
  routeStops: RouteStopPoint[];
  addedIds: Set<string>;
  addedStopIds: Set<string>;
  pendingIds: Set<string>;
  pendingStopIds: Set<string>;
  onExplorePlace: (place: NearbyPlace, parentName: string) => void;
  onAddPlace: (place: NearbyPlace, parentName: string) => void;
  onExploreStop: (stop: RouteHighwayStop) => void;
  onAddStop: (stop: RouteHighwayStop) => void;
}) {
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);

  function handleViewMap(id: string) {
    setHighlightedId((current) => (current === id ? null : id));
    mapRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  const legs = useMemo<LegSuggestions[]>(() => {
    const out: LegSuggestions[] = [];
    // Each interior stop is the "to" of one leg and the "from" of the next —
    // show its nearby places only once (as "to"), or every destination's
    // suggestions would repeat back-to-back.
    const shownStopIds = new Set<string>();
    for (let i = 0; i < routeStops.length - 1; i++) {
      const from = routeStops[i];
      const to = routeStops[i + 1];
      const nearFrom = shownStopIds.has(from.id) ? [] : getNearbyPlaces(from.id);
      shownStopIds.add(from.id);
      const nearTo = shownStopIds.has(to.id) ? [] : getNearbyPlaces(to.id);
      shownStopIds.add(to.id);
      out.push({ from, to, highwayStops: getRouteHighwayStopsBetween(from.id, to.id), nearFrom, nearTo });
    }
    return out;
  }, [routeStops]);

  // One arbitrary-route attraction search per leg — works identically
  // whether `from`/`to` are catalog destinations, manually-searched places,
  // or a mix, since it never depends on betweenIds matching two catalog ids.
  const attractionRequests = useMemo<AttractionDiscoveryRequest[]>(
    () => legs.map((leg) => ({ key: `${leg.from.id}:${leg.to.id}`, origin: leg.from, destination: leg.to })),
    [legs]
  );
  const attractionDiscovery = useRouteAttractionDiscovery(attractionRequests);

  // Per leg: which discovered attractions are actually new — excludes
  // whatever's already in the trip or already shown as a curated suggestion
  // for this same leg, so curated and dynamic results never produce
  // duplicate cards. Capped to 4 per leg so a dense corridor doesn't flood
  // the page.
  const legsWithDiscovered = legs.map((leg) => {
    const excludeIds = new Set<string>([
      ...addedIds,
      leg.from.id,
      leg.to.id,
      ...leg.highwayStops.map((s) => s.id),
      ...leg.nearFrom.map((p) => p.id),
      ...leg.nearTo.map((p) => p.id),
    ]);
    const discovery = attractionDiscovery[`${leg.from.id}:${leg.to.id}`];
    const discoveredMatches =
      discovery?.status === "success" ? discovery.matches.filter((m) => !excludeIds.has(m.place.id)).slice(0, 4) : [];
    return { leg, discovery, discoveredMatches };
  });

  // One live-detour request per curated highway stop AND per discovered
  // attraction, per leg — the key ties the result to this exact
  // origin/stop/destination combination, so moving the same stop into a
  // different leg (a reordered route) naturally gets a fresh calculation
  // instead of reusing a stale cached one. Discovered attractions reuse this
  // exact same hook/client as curated stops — no separate detour pipeline.
  const detourRequests: DetourRequest[] = [
    ...legs.flatMap((leg) =>
      leg.highwayStops.map((stop) => ({
        key: `${leg.from.id}:${leg.to.id}:${stop.id}`,
        origin: leg.from,
        stop,
        destination: leg.to,
      }))
    ),
    ...legsWithDiscovered.flatMap(({ leg, discoveredMatches }) =>
      discoveredMatches.map((m) => ({
        key: `${leg.from.id}:${leg.to.id}:discovered:${m.place.id}`,
        origin: leg.from,
        stop: m.place,
        destination: leg.to,
      }))
    ),
  ];
  const liveDetours = useLiveRouteDetours(detourRequests);

  const mapStops = routeStops.map((s) => ({ id: s.id, name: s.name, district: "", x: 0, y: 0, lat: s.lat, lng: s.lng }));

  if (routeStops.length < 2) {
    return (
      <div className="rounded-2xl border border-dashed border-navy/20 px-5 py-10 text-center">
        <RouteIcon size={22} className="mx-auto mb-2 text-navy/40" />
        <p className="font-body text-sm text-text-grey">
          Add a starting location and at least one destination first &mdash; Route Discovery shows suggestions
          along your current journey.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-2xl border border-navy/10 bg-white p-5">
        <h2 className="font-heading text-lg font-bold text-navy">What can I explore along my journey?</h2>
        <p className="mt-1 font-body text-sm text-text-grey">
          Based on your current route: {routeStops.map((s) => s.name).join(" → ")}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[65fr_35fr]">
        <div className="flex flex-col gap-6">
          {legsWithDiscovered.map(({ leg, discovery, discoveredMatches }) => {
            const hasCurated = leg.highwayStops.length > 0 || leg.nearFrom.length > 0 || leg.nearTo.length > 0;
            const isLoadingDiscovery = !discovery || discovery.status === "loading";
            const hasAnything = hasCurated || discoveredMatches.length > 0;
            return (
              <div key={`${leg.from.id}-${leg.to.id}`} className="flex flex-col gap-3">
                <p className="font-heading text-sm font-semibold text-navy">
                  {leg.from.name} &rarr; {leg.to.name}
                </p>
                {!hasAnything && !isLoadingDiscovery && (
                  <p className="font-body text-xs text-text-grey">No suggestions found along this leg yet.</p>
                )}
                {!hasAnything && isLoadingDiscovery && (
                  <p className="flex items-center gap-1.5 font-body text-xs text-text-grey">
                    <Loader2 size={12} className="animate-spin" /> Looking for stops along this leg...
                  </p>
                )}
                {leg.highwayStops.map((stop) => (
                  <RouteStopCard
                    key={stop.id}
                    stop={stop}
                    added={addedStopIds.has(stop.id)}
                    pending={pendingStopIds.has(stop.id)}
                    liveDetour={liveDetours[`${leg.from.id}:${leg.to.id}:${stop.id}`]}
                    onExplore={() => onExploreStop(stop)}
                    onAdd={() => onAddStop(stop)}
                    onViewMap={() => handleViewMap(stop.id)}
                    viewMapActive={highlightedId === stop.id}
                  />
                ))}
                {leg.nearFrom.slice(0, 2).map((place) => (
                  <NearbyPlaceCard
                    key={place.id}
                    place={place}
                    parentName={`near ${leg.from.name}`}
                    added={addedIds.has(place.id)}
                    pending={pendingIds.has(place.id)}
                    onExplore={() => onExplorePlace(place, leg.from.name)}
                    onAdd={() => onAddPlace(place, leg.from.name)}
                    onViewMap={() => handleViewMap(place.id)}
                    viewMapActive={highlightedId === place.id}
                  />
                ))}
                {leg.nearTo.slice(0, 2).map((place) => (
                  <NearbyPlaceCard
                    key={place.id}
                    place={place}
                    parentName={`near ${leg.to.name}`}
                    added={addedIds.has(place.id)}
                    pending={pendingIds.has(place.id)}
                    onExplore={() => onExplorePlace(place, leg.to.name)}
                    onAdd={() => onAddPlace(place, leg.to.name)}
                    onViewMap={() => handleViewMap(place.id)}
                    viewMapActive={highlightedId === place.id}
                  />
                ))}
                {discoveredMatches.map((match) => {
                  const legName = `${leg.from.name} → ${leg.to.name}`;
                  return (
                    <NearbyPlaceCard
                      key={`discovered-${match.place.id}`}
                      place={match.place}
                      added={addedIds.has(match.place.id)}
                      pending={pendingIds.has(match.place.id)}
                      suggested
                      distanceFromRouteKm={match.distanceFromRouteKm}
                      liveDetour={liveDetours[`${leg.from.id}:${leg.to.id}:discovered:${match.place.id}`]}
                      onExplore={() => onExplorePlace(match.place, legName)}
                      onAdd={() => onAddPlace(match.place, legName)}
                      onViewMap={() => handleViewMap(match.place.id)}
                      viewMapActive={highlightedId === match.place.id}
                    />
                  );
                })}
                {hasCurated && discovery?.status === "error" && (
                  <p className="font-body text-[11px] text-text-grey/70">
                    Couldn&rsquo;t search for more stops along this route.
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div ref={mapRef} className="h-64 overflow-hidden rounded-2xl lg:h-full lg:min-h-[320px]">
          <RouteMap stops={mapStops} showFitControl selectedId={highlightedId ?? undefined} onSelectStop={setHighlightedId} />
        </div>
      </div>

      <p className="font-body text-[11px] italic text-text-grey/80">
        Detour figures tagged &ldquo;Indicative&rdquo; are straight-line estimates, not road distances. Figures
        labeled &ldquo;Live route&rdquo; come from a real road-routing calculation.
      </p>
    </div>
  );
}
