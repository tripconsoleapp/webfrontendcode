"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, CheckCircle2, MapPin, Route as RouteIcon, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { DestinationStop } from "@/components/trips/itinerary-stop-card";
import {
  DestinationDiscoveryFilters,
  DiscoveryDestination,
  getAllDestinations,
  getDiscoveryDestinationById,
  getFoodDiscoveryItems,
  getHeritageAndCultureDestinations,
  getHiddenGemDestinations,
  getLocalExperiences,
  getNatureAndAdventureDestinations,
  getNearbyPlaceById,
  getPopularDestinations,
  getRelatedPlaces,
  NearbyPlace,
  RouteHighwayStop,
} from "@/lib/discovery-data";
import { DestinationDiscovery } from "./destination-discovery";
import { NearbyDiscovery } from "./nearby-discovery";
import { RouteDiscovery, RouteStopPoint } from "./route-discovery";
import { MiniDestinationCard, MiniPlaceCard } from "./discovery-cards";
import { DiscoveryPlaceDetail, PlaceDetailDrawer } from "./place-detail-drawer";

type Mode = "landing" | "destination" | "nearby" | "route";

type DetailState =
  | { kind: "destination"; data: DiscoveryDestination }
  | { kind: "nearby"; data: NearbyPlace; parentName?: string }
  | { kind: "route"; data: RouteHighwayStop }
  | null;

interface TripStopLike {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

function toStop(id: string, name: string, district: string, lat: number, lng: number, nights: number, overnight: boolean): DestinationStop {
  return { id, name, district, x: 0, y: 0, lat, lng, nights, overnight };
}

function Rail({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="font-heading text-base font-bold text-navy">{title}</h3>
      <div className="flex gap-4 overflow-x-auto pb-2">{children}</div>
    </div>
  );
}

const MODE_TABS = [
  { id: "destination" as const, label: "Destination", icon: Search },
  { id: "nearby" as const, label: "Nearby", icon: MapPin },
  { id: "route" as const, label: "Route", icon: RouteIcon },
];

export function DiscoveryEngine({
  tripDestinations,
  startLocation,
  onAddPlace,
  onClose,
}: {
  tripDestinations: TripStopLike[];
  startLocation: TripStopLike;
  /** May return a success/failure boolean (Discovery awaits it for accurate
   *  feedback); callers that don't care can ignore the return value. */
  onAddPlace: (stop: DestinationStop) => Promise<boolean> | void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<Mode>("landing");
  // Owned here (not inside NearbyDiscovery/DestinationDiscovery) so a
  // "Discover nearby" deep-link or a mode switch never loses the user's
  // selected center or filters, even though each mode panel unmounts when
  // not active (kept that way so each mode's embedded Leaflet map always
  // initializes against a real, visible container instead of a hidden one).
  const [nearbyCenterId, setNearbyCenterId] = useState<string | undefined>(undefined);
  // Seeded with the traveler's real starting coordinates so recommendDestinations
  // can score "close to your starting location" from the first render, not
  // just after the user touches a filter.
  const [destFilters, setDestFilters] = useState<DestinationDiscoveryFilters>(() => ({
    interests: [],
    startLocationCoords:
      Number.isFinite(startLocation.lat) && Number.isFinite(startLocation.lng)
        ? { lat: startLocation.lat, lng: startLocation.lng }
        : undefined,
  }));
  const [detail, setDetail] = useState<DetailState>(null);
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const addedIds = useMemo(() => new Set(tripDestinations.map((d) => d.id)), [tripDestinations]);

  const effectiveCenterId = nearbyCenterId ?? tripDestinations[0]?.id ?? getAllDestinations()[0].id;

  const routeStops = useMemo<RouteStopPoint[]>(() => {
    const all = [startLocation, ...tripDestinations];
    return all.filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng));
  }, [startLocation, tripDestinations]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Escape closes the topmost layer only — the detail drawer handles its
  // own Escape when it's open, so this only fires the rest of the time.
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !detail) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [detail, onClose]);

  async function handleAdd(id: string, name: string, build: () => DestinationStop) {
    if (addedIds.has(id) || pendingIds.has(id)) return; // prevents duplicate/in-flight double-adds
    setPendingIds((current) => new Set(current).add(id));
    try {
      const result = await onAddPlace(build());
      if (result === false) {
        setToast({ type: "error", message: `Couldn't add ${name}. Please try again.` });
      } else {
        setToast({ type: "success", message: `${name} added to your trip.` });
      }
    } catch {
      setToast({ type: "error", message: `Couldn't add ${name}. Please try again.` });
    } finally {
      setPendingIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  }

  function addDestination(d: DiscoveryDestination) {
    void handleAdd(d.id, d.name, () => toStop(d.id, d.name, d.district, d.lat, d.lng, d.recommendedDays, true));
  }

  function addNearbyPlace(p: NearbyPlace) {
    void handleAdd(p.id, p.name, () => toStop(p.id, p.name, p.category, p.lat, p.lng, 0, false));
  }

  function addRouteStop(s: RouteHighwayStop) {
    void handleAdd(s.id, s.name, () => toStop(s.id, s.name, s.category, s.lat, s.lng, 0, false));
  }

  function openDestinationDetail(d: DiscoveryDestination) {
    setDetail({ kind: "destination", data: d });
  }

  function openNearbyDetail(p: NearbyPlace, parentName?: string) {
    setDetail({ kind: "nearby", data: p, parentName });
  }

  function openRouteDetail(s: RouteHighwayStop) {
    setDetail({ kind: "route", data: s });
  }

  function selectRelatedNearby(id: string) {
    const related = getNearbyPlaceById(id);
    if (!related) return;
    openNearbyDetail(related, getDiscoveryDestinationById(related.parentDestinationId)?.name);
  }

  function goToNearbyFor(destinationId: string) {
    setNearbyCenterId(destinationId);
    setMode("nearby");
    setDetail(null);
  }

  const detailView: DiscoveryPlaceDetail | null = useMemo(() => {
    if (!detail) return null;
    if (detail.kind === "destination") {
      const d = detail.data;
      return {
        id: d.id,
        name: d.name,
        image: d.image,
        category: d.categories[0] ?? "destination",
        locationLabel: d.district,
        description: d.description,
        lat: d.lat,
        lng: d.lng,
        highlights: d.attractions,
        recommendedDuration: `${d.recommendedDays} day${d.recommendedDays === 1 ? "" : "s"}`,
        bestTimeToVisit: d.bestTimeToVisit,
        indicativeCost: `₹${d.budgetPerDayINR[0].toLocaleString("en-IN")}–${d.budgetPerDayINR[1].toLocaleString("en-IN")}/day`,
        demoNote: "Budget and duration shown are indicative demonstration figures for this preview.",
      };
    }
    if (detail.kind === "nearby") {
      const p = detail.data;
      return {
        id: p.id,
        name: p.name,
        image: p.image,
        category: p.category,
        locationLabel: detail.parentName ? `Near ${detail.parentName}` : "Nearby attraction",
        description: p.description,
        lat: p.lat,
        lng: p.lng,
        highlights: p.highlights,
        whyVisit: p.whyVisit,
        distanceLabel: `${p.distanceFromDestinationKm} km`,
        recommendedDuration: p.recommendedDuration,
        bestTimeToVisit: p.bestTimeToVisit,
        indicativeCost: p.indicativeCost,
        demoNote: "Distance, duration, and cost shown are indicative demonstration figures, not live data.",
        relatedPlaces: getRelatedPlaces(p).map((r) => ({ id: r.id, name: r.name, image: r.image })),
      };
    }
    const s = detail.data;
    return {
      id: s.id,
      name: s.name,
      image: s.image,
      category: s.category,
      locationLabel: "Along your route",
      description: s.description,
      lat: s.lat,
      lng: s.lng,
      distanceLabel: `~${s.detourKm} km detour`,
      recommendedDuration: s.recommendedDuration,
      demoNote: `Indicative detour of ~${s.detourMinutes} min — a demonstration estimate, not a live routing result.`,
    };
  }, [detail]);

  function handleDrawerAdd() {
    if (!detail) return;
    if (detail.kind === "destination") addDestination(detail.data);
    if (detail.kind === "nearby") addNearbyPlace(detail.data);
    if (detail.kind === "route") addRouteStop(detail.data);
  }

  const detailAdded = detail ? addedIds.has(detail.data.id) : false;
  const detailPending = detail ? pendingIds.has(detail.data.id) : false;

  const popularDestinations = getPopularDestinations();
  const hiddenGems = getHiddenGemDestinations();
  const natureAdventure = getNatureAndAdventureDestinations();
  const heritageCulture = getHeritageAndCultureDestinations();
  const localExperiences = getLocalExperiences();
  const foodDiscovery = getFoodDiscoveryItems();

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[1000] flex flex-col bg-[var(--color-mint-100)]"
    >
      <div className="flex shrink-0 flex-col gap-2 border-b border-navy/10 bg-white px-4 py-3 sm:gap-0 sm:px-8">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            {mode !== "landing" && (
              <button
                type="button"
                onClick={() => setMode("landing")}
                className="shrink-0 font-body text-sm font-semibold text-text-grey transition-colors hover:text-navy"
              >
                Discover Kerala
              </button>
            )}
            {mode !== "landing" && <span className="shrink-0 text-navy/30">/</span>}
            <span className="truncate font-heading text-sm font-bold text-navy">
              {mode === "landing" && "Discover Kerala"}
              {mode === "destination" && "Find My Destination"}
              {mode === "nearby" && "Explore Nearby"}
              {mode === "route" && "Discover Along My Route"}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-navy/[0.04] py-2 pl-3 pr-2 font-body text-xs font-semibold text-navy transition-colors hover:bg-navy/10 sm:pl-4"
          >
            <span className="hidden sm:inline">Back to Trip</span>
            <span className="flex h-5 w-5 items-center justify-center rounded-full">
              <X size={14} />
            </span>
          </button>
        </div>

        {mode !== "landing" && (
          <div className="flex items-center gap-1 overflow-x-auto rounded-full bg-navy/[0.04] p-1 sm:w-fit">
            {MODE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 font-body text-xs font-semibold transition-colors",
                  mode === tab.id ? "bg-white text-navy shadow-sm" : "text-text-grey hover:text-navy"
                )}
              >
                <tab.icon size={12} /> {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
        {mode === "landing" && (
          <div className="mx-auto flex max-w-6xl flex-col gap-10">
            <div className="flex flex-col gap-3 text-center">
              <h1 className="font-heading text-3xl font-bold text-navy sm:text-4xl">
                Discover Kerala — Find places worth travelling for.
              </h1>
              <p className="mx-auto max-w-xl font-body text-base text-text-grey">
                Browse curated destinations, explore what&apos;s nearby, or find stops along your journey — then
                add anything you like straight to your trip.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setMode("destination")}
                className="flex flex-col items-start gap-2 rounded-2xl border border-navy/10 bg-white p-5 text-left shadow-sm transition-shadow hover:shadow-md"
              >
                <Search size={20} className="text-orange" />
                <p className="font-heading text-base font-bold text-navy">Find My Destination</p>
                <p className="font-body text-sm text-text-grey">Where should I go? Tell us your interests.</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setNearbyCenterId(tripDestinations[0]?.id);
                  setMode("nearby");
                }}
                className="flex flex-col items-start gap-2 rounded-2xl border border-navy/10 bg-white p-5 text-left shadow-sm transition-shadow hover:shadow-md"
              >
                <MapPin size={20} className="text-orange" />
                <p className="font-heading text-base font-bold text-navy">Explore Nearby</p>
                <p className="font-body text-sm text-text-grey">What else can I explore at a destination?</p>
              </button>
              <button
                type="button"
                onClick={() => setMode("route")}
                className="flex flex-col items-start gap-2 rounded-2xl border border-navy/10 bg-white p-5 text-left shadow-sm transition-shadow hover:shadow-md"
              >
                <RouteIcon size={20} className="text-orange" />
                <p className="font-heading text-base font-bold text-navy">Discover Along My Route</p>
                <p className="font-body text-sm text-text-grey">What can I explore along my journey?</p>
              </button>
            </div>

            <Rail title="Popular Destinations">
              {popularDestinations.map((d) => (
                <MiniDestinationCard key={d.id} destination={d} onClick={() => openDestinationDetail(d)} />
              ))}
            </Rail>
            <Rail title="Hidden Gems">
              {hiddenGems.map((d) => (
                <MiniDestinationCard key={d.id} destination={d} onClick={() => openDestinationDetail(d)} />
              ))}
            </Rail>
            <Rail title="Nature & Adventure">
              {natureAdventure.map((d) => (
                <MiniDestinationCard key={d.id} destination={d} onClick={() => openDestinationDetail(d)} />
              ))}
            </Rail>
            <Rail title="Heritage & Culture">
              {heritageCulture.map((d) => (
                <MiniDestinationCard key={d.id} destination={d} onClick={() => openDestinationDetail(d)} />
              ))}
            </Rail>
            <Rail title="Local Experiences">
              {localExperiences.map((item) =>
                item.kind === "destination" ? (
                  <MiniDestinationCard key={item.data.id} destination={item.data} onClick={() => openDestinationDetail(item.data)} />
                ) : (
                  <MiniPlaceCard
                    key={item.data.id}
                    place={item.data}
                    onClick={() => openNearbyDetail(item.data, getDiscoveryDestinationById(item.data.parentDestinationId)?.name)}
                  />
                )
              )}
            </Rail>
            <Rail title="Food Discovery">
              {foodDiscovery.map((item) =>
                item.kind === "destination" ? (
                  <MiniDestinationCard key={item.data.id} destination={item.data} onClick={() => openDestinationDetail(item.data)} />
                ) : (
                  <MiniPlaceCard
                    key={item.data.id}
                    place={item.data}
                    onClick={() => openNearbyDetail(item.data, getDiscoveryDestinationById(item.data.parentDestinationId)?.name)}
                  />
                )
              )}
            </Rail>
          </div>
        )}

        {mode === "destination" && (
          <div className="mx-auto max-w-6xl">
            <DestinationDiscovery
              defaultStartLocationName={startLocation.name}
              filters={destFilters}
              onFiltersChange={setDestFilters}
              addedIds={addedIds}
              pendingIds={pendingIds}
              onExplore={openDestinationDetail}
              onAdd={addDestination}
            />
          </div>
        )}

        {mode === "nearby" && (
          <div className="mx-auto max-w-6xl">
            <NearbyDiscovery
              tripDestinations={tripDestinations}
              centerId={effectiveCenterId}
              onCenterChange={setNearbyCenterId}
              addedIds={addedIds}
              pendingIds={pendingIds}
              onExplore={openNearbyDetail}
              onAdd={addNearbyPlace}
            />
          </div>
        )}

        {mode === "route" && (
          <div className="mx-auto max-w-6xl">
            <RouteDiscovery
              routeStops={routeStops}
              addedIds={addedIds}
              addedStopIds={addedIds}
              pendingIds={pendingIds}
              pendingStopIds={pendingIds}
              onExplorePlace={openNearbyDetail}
              onAddPlace={addNearbyPlace}
              onExploreStop={openRouteDetail}
              onAddStop={addRouteStop}
            />
          </div>
        )}
      </div>

      <AnimatePresence>
        {detailView && (
          <PlaceDetailDrawer
            open={Boolean(detailView)}
            place={detailView}
            added={detailAdded}
            pending={detailPending}
            onClose={() => setDetail(null)}
            onAddToTrip={handleDrawerAdd}
            onDiscoverNearby={detail?.kind === "destination" ? () => goToNearbyFor(detail.data.id) : undefined}
            onSelectRelated={detail?.kind === "nearby" ? selectRelatedNearby : undefined}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed inset-x-0 bottom-5 z-[1300] flex justify-center px-4"
          >
            <div
              role="status"
              className={cn(
                "flex items-center gap-2 rounded-full px-4 py-2.5 font-body text-sm font-semibold shadow-lg",
                toast.type === "success" ? "bg-navy text-white" : "bg-destructive text-white"
              )}
            >
              {toast.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              {toast.message}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>,
    document.body
  );
}

export type { Mode as DiscoveryEngineMode };
