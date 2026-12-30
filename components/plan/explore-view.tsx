"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  List,
  Map as MapIcon,
  MapPin,
  Palette,
  Route as RouteIcon,
  Search,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { haversineKm } from "@/lib/plan/route";
import { monthsLabel } from "@/lib/plan/months";
import {
  DESTINATIONS,
  ROUTES,
  destinationsNear,
  getPlaces,
  placesByThemes,
  placesForDestination,
  searchDestinations,
} from "@/lib/plan/data";
import {
  ALL_VISUAL_REGIONS,
  REGION_VISUALS,
  THEME_VISUALS,
  destinationVisualRegion,
  getDestinationImage,
  type VisualRegion,
} from "@/lib/plan/images";
import { ALL_THEMES, THEME_LABELS, TRIP_TYPE_LABELS, type Theme, type Place, type TripType } from "@/lib/plan/types";
import { useTripDraft } from "@/lib/plan/trip-draft";
import { PlaceCard } from "@/components/plan/place-card";
import { ThemeTile } from "@/components/plan/theme-tile";
import { DestinationCard } from "@/components/plan/destination-card";
import { RouteCard } from "@/components/plan/route-card";
import { FallbackVisual } from "@/components/plan/fallback-visual";
import { RoughDaysChips } from "@/components/plan/rough-days-chips";
import { AddedToTripToast, TRIP_BAR_HEIGHT, TripActionBar } from "@/components/plan/trip-action-bar";

const ExploreMap = dynamic(() => import("@/components/plan/explore-map"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full animate-pulse rounded-2xl border border-navy/10 bg-navy/5" />
  ),
});

type ExploreMode = "theme" | "destination" | "routes";
type ViewMode = "list" | "map";
type SortKey = "nearest" | "duration" | "name";
type DaysFilter = "any" | "short" | "medium" | "long";

const EXPLORE_TABS: { mode: ExploreMode; label: string; icon: typeof Palette }[] = [
  { mode: "theme", label: "By theme", icon: Palette },
  { mode: "destination", label: "By destination", icon: MapPin },
  { mode: "routes", label: "Ready routes", icon: RouteIcon },
];

const DAYS_FILTER_OPTIONS: { value: DaysFilter; label: string; test: (days: number) => boolean }[] = [
  { value: "any", label: "Any length", test: () => true },
  { value: "short", label: "1–2 days", test: (d) => d <= 2 },
  { value: "medium", label: "3–4 days", test: (d) => d >= 3 && d <= 4 },
  { value: "long", label: "5+ days", test: (d) => d >= 5 },
];

function ExploreTabs({ active, counts }: { active: ExploreMode; counts: Record<ExploreMode, number> }) {
  return (
    <div className="flex flex-wrap gap-2">
      {EXPLORE_TABS.map((tab) => {
        const selected = active === tab.mode;
        const Icon = tab.icon;
        return (
          <Link
            key={tab.mode}
            href={`/plan/explore?mode=${tab.mode}`}
            className={cn(
              "flex items-center gap-2 rounded-full border px-4 py-2 font-body text-sm font-medium transition-colors",
              selected ? "border-navy bg-navy text-white" : "border-navy/10 bg-white text-navy hover:border-navy/30"
            )}
          >
            <Icon size={15} />
            {tab.label}
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                selected ? "bg-white/20 text-white" : "bg-navy/5 text-text-grey"
              )}
            >
              {counts[tab.mode]}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

function ViewModeToggle({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  return (
    <div className="flex shrink-0 items-center gap-1 rounded-full border border-navy/10 bg-white p-1">
      {(["list", "map"] as const).map((v) => {
        const Icon = v === "list" ? List : MapIcon;
        const selected = value === v;
        return (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            aria-pressed={selected}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-body text-sm font-medium capitalize transition-colors",
              selected ? "bg-navy text-white" : "text-navy hover:bg-navy/5"
            )}
          >
            <Icon size={14} />
            {v}
          </button>
        );
      })}
    </div>
  );
}

function PageHeader({
  heading,
  subtitle,
  viewMode,
  onViewModeChange,
}: {
  heading: string;
  subtitle: string;
  viewMode: ViewMode;
  onViewModeChange: (v: ViewMode) => void;
}) {
  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-navy sm:text-3xl">{heading}</h1>
          <p className="mt-1 font-body text-sm text-text-grey">{subtitle}</p>
        </div>
        <ViewModeToggle value={viewMode} onChange={onViewModeChange} />
      </div>
      <p className="mt-3 font-body text-sm text-text-grey">
        Pick places from any theme or destination. They all go into one trip. When you are done, tap Continue.
      </p>
    </div>
  );
}

function sortPlaces(places: Place[], sort: SortKey, cartPlaces: Place[]): Place[] {
  const copy = [...places];
  if (sort === "name") {
    copy.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sort === "duration") {
    copy.sort((a, b) => a.visitHours - b.visitHours);
  } else if (sort === "nearest" && cartPlaces.length > 0) {
    copy.sort((a, b) => {
      const da = Math.min(...cartPlaces.map((c) => haversineKm(a, c)));
      const db = Math.min(...cartPlaces.map((c) => haversineKm(b, c)));
      return da - db;
    });
  }
  return copy;
}

interface ExploreViewProps {
  mode: ExploreMode | null;
  /** Preselects a theme filter — set when arriving via /plan?mode=theme&theme=<id> (e.g. a dashboard chip). */
  initialTheme?: Theme | null;
  /** Opens a destination directly — set when arriving via /plan?mode=destination&dest=<id>. Falls back to the plain search/list view if the id doesn't match anything. */
  initialDestinationId?: string | null;
  /** Prefills the destination search box — set when arriving with ?q=. */
  initialQuery?: string;
  /** Reveals each place's verified flag — set via ?internal=1, never part
   *  of the public /plan flow. */
  internal?: boolean;
  /** Saves a trip type into the draft on arrival — set via ?type=<id>
   *  (e.g. the "Plan a pilgrimage" strip row on /trips/new), the same
   *  field /plan's own "who is travelling" step writes. */
  initialTripType?: TripType | null;
}

export function ExploreView({
  mode,
  initialTheme = null,
  initialDestinationId = null,
  initialQuery = "",
  internal = false,
  initialTripType = null,
}: ExploreViewProps) {
  const router = useRouter();
  const { draft, isHydrated, addPlace, removePlace, setRoughDays, setCart, setTripType } = useTripDraft();
  const [selectedThemes, setSelectedThemes] = useState<Theme[]>(initialTheme ? [initialTheme] : []);
  const [themeSort, setThemeSort] = useState<SortKey>("name");
  const [destQuery, setDestQuery] = useState(initialQuery);
  const [destRegionFilter, setDestRegionFilter] = useState<VisualRegion | "all">("all");
  const [selectedDestinationId, setSelectedDestinationId] = useState<string | null>(initialDestinationId);
  const [routeTripTypeFilter, setRouteTripTypeFilter] = useState<TripType | "all">("all");
  const [routeDaysFilter, setRouteDaysFilter] = useState<DaysFilter>("any");
  const [previewedRouteId, setPreviewedRouteId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [toastKey, setToastKey] = useState(0);

  useEffect(() => {
    // Guarded on isHydrated — before that, setTripType points at the
    // "guest" draft, not the signed-in user's, and the type would be lost
    // when this page is opened directly or reloaded.
    if (isHydrated && initialTripType) setTripType(initialTripType);
    // Only ever applies the type carried in on arrival — not a sync with
    // the draft afterwards, same as /plan/page.tsx's own ?type= handling.
  }, [isHydrated, initialTripType, setTripType]);

  useEffect(() => {
    if (toastKey === 0) return;
    const timer = setTimeout(() => setToastKey(0), 3000);
    return () => clearTimeout(timer);
  }, [toastKey]);

  function handleAddPlace(placeId: string) {
    addPlace(placeId);
    setToastKey((key) => key + 1);
  }

  const showRoughDaysPrompt = draft.cart.length > 0 && draft.roughDays === null;
  const cartPlaces = useMemo(() => getPlaces(draft.cart), [draft.cart]);

  function toggleTheme(theme: Theme) {
    setSelectedThemes((prev) => (prev.includes(theme) ? prev.filter((t) => t !== theme) : [...prev, theme]));
    setPreviewedRouteId(null);
  }

  const themePlaces = useMemo(() => placesByThemes(selectedThemes), [selectedThemes]);
  const sortedThemePlaces = useMemo(
    () => sortPlaces(themePlaces, themeSort, cartPlaces),
    [themePlaces, themeSort, cartPlaces]
  );

  const destinationsWithVisualRegion = useMemo(
    () =>
      DESTINATIONS.map((d) => ({
        destination: d,
        visualRegion: destinationVisualRegion(
          d.region,
          placesForDestination(d.id).map((p) => p.themes)
        ),
      })),
    []
  );
  const destinationResults = useMemo(() => {
    const matches = searchDestinations(destQuery);
    const matchIds = new Set(matches.map((d) => d.id));
    return destinationsWithVisualRegion.filter(
      ({ destination, visualRegion }) =>
        matchIds.has(destination.id) && (destRegionFilter === "all" || visualRegion === destRegionFilter)
    );
  }, [destQuery, destRegionFilter, destinationsWithVisualRegion]);
  const selectedDestination = useMemo(
    () => DESTINATIONS.find((d) => d.id === selectedDestinationId) ?? null,
    [selectedDestinationId]
  );
  const destinationPlaces = useMemo(
    () => (selectedDestination ? placesForDestination(selectedDestination.id) : []),
    [selectedDestination]
  );
  const destinationThemes = useMemo(
    () => Array.from(new Set(destinationPlaces.flatMap((p) => p.themes))),
    [destinationPlaces]
  );
  const nearbyDestinations = useMemo(() => {
    if (!selectedDestination) return [];
    const firstPlace = destinationPlaces[0];
    if (!firstPlace) return [];
    return destinationsNear(firstPlace, selectedDestination.id, haversineKm).slice(0, 2);
  }, [selectedDestination, destinationPlaces]);

  const filteredRoutes = useMemo(() => {
    const dayTest = DAYS_FILTER_OPTIONS.find((o) => o.value === routeDaysFilter)!.test;
    const filtered = ROUTES.filter(
      (r) => (routeTripTypeFilter === "all" || r.tripTypes.includes(routeTripTypeFilter)) && dayTest(r.days)
    );
    const suits = (r: (typeof ROUTES)[number]) => Boolean(draft.tripType && r.tripTypes.includes(draft.tripType));
    return [...filtered].sort((a, b) => Number(suits(b)) - Number(suits(a)));
  }, [routeTripTypeFilter, routeDaysFilter, draft.tripType]);

  function applyRoute(routeId: string) {
    const route = ROUTES.find((r) => r.id === routeId);
    if (!route) return;
    setCart(route.placeIds);
    setRoughDays(route.days);
    router.push("/plan/cart");
  }

  function previewRouteOnMap(routeId: string) {
    setPreviewedRouteId(routeId);
    setViewMode("map");
  }

  const previewedRoute = previewedRouteId ? ROUTES.find((r) => r.id === previewedRouteId) ?? null : null;

  const mapPlaces = useMemo(() => {
    if (mode === "theme") return sortedThemePlaces;
    if (mode === "destination") {
      if (selectedDestination) return destinationPlaces;
      return destinationResults.flatMap(({ destination }) => placesForDestination(destination.id));
    }
    if (mode === "routes") return previewedRoute ? getPlaces(previewedRoute.placeIds) : [];
    return [];
  }, [mode, sortedThemePlaces, selectedDestination, destinationPlaces, destinationResults, previewedRoute]);

  const tabCounts: Record<ExploreMode, number> = {
    theme: themePlaces.length,
    destination: destinationsWithVisualRegion.length,
    routes: ROUTES.length,
  };

  if (!mode) {
    return (
      <div className="min-h-screen bg-[#FAF8F5]">
        <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
          <p className="text-text-grey">
            Pick a starting point:{" "}
            <Link href="/plan/explore?mode=theme" className="font-medium text-navy underline underline-offset-2">
              browse by theme
            </Link>{" "}
            or{" "}
            <Link href="/plan/explore?mode=destination" className="font-medium text-navy underline underline-offset-2">
              browse by destination
            </Link>
            , or{" "}
            <Link href="/plan/explore?mode=routes" className="font-medium text-navy underline underline-offset-2">
              pick a ready route
            </Link>
            .
          </p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <main
        className="mx-auto max-w-[1200px] px-4 py-8 transition-[padding-bottom] duration-200 sm:px-6 sm:py-10"
        style={{ paddingBottom: draft.cart.length > 0 ? TRIP_BAR_HEIGHT + 32 : undefined }}
      >
        <Link href="/plan" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
          <ArrowLeft size={15} />
          Back
        </Link>

        <div className="mt-5">
          <ExploreTabs active={mode} counts={tabCounts} />
        </div>

        <div className="mt-6 flex flex-col gap-8 lg:flex-row">
          <div className={cn("min-w-0 flex-1", viewMode === "map" && "hidden lg:block")}>
            {mode === "routes" ? (
              <div>
                <PageHeader
                  heading="Ready routes"
                  subtitle="Curated itineraries you can adopt in one click, then adjust from there."
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                />

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRouteTripTypeFilter("all")}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 font-body text-sm font-medium transition-colors",
                      routeTripTypeFilter === "all"
                        ? "border-navy bg-navy text-white"
                        : "border-navy/20 text-navy hover:bg-navy/5"
                    )}
                  >
                    All
                  </button>
                  {(Object.keys(TRIP_TYPE_LABELS) as TripType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setRouteTripTypeFilter(t)}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 font-body text-sm font-medium transition-colors",
                        routeTripTypeFilter === t
                          ? "border-navy bg-navy text-white"
                          : "border-navy/20 text-navy hover:bg-navy/5"
                      )}
                    >
                      {TRIP_TYPE_LABELS[t]}
                    </button>
                  ))}

                  <select
                    value={routeDaysFilter}
                    onChange={(e) => setRouteDaysFilter(e.target.value as DaysFilter)}
                    className="ml-auto rounded-full border border-navy/15 bg-white px-3.5 py-1.5 font-body text-sm text-navy outline-none focus:border-navy"
                  >
                    {DAYS_FILTER_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-5 flex flex-col gap-4">
                  {filteredRoutes.length === 0 ? (
                    <EmptyState label="No routes match these filters yet." clearLabel="Clear filters" onClear={() => {
                      setRouteTripTypeFilter("all");
                      setRouteDaysFilter("any");
                    }} />
                  ) : (
                    filteredRoutes.map((route) => (
                      <RouteCard
                        key={route.id}
                        route={route}
                        stops={getPlaces(route.placeIds)}
                        suitsCurrentTripType={Boolean(draft.tripType && route.tripTypes.includes(draft.tripType))}
                        onUseRoute={() => applyRoute(route.id)}
                        onPreviewOnMap={() => previewRouteOnMap(route.id)}
                      />
                    ))
                  )}
                </div>
              </div>
            ) : mode === "theme" ? (
              <div>
                <PageHeader
                  heading="Choose a theme"
                  subtitle="Pick as many as fit — we'll show places that match any of them."
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                />

                <div className="mt-5 flex flex-wrap gap-2.5">
                  {ALL_THEMES.map((theme) => (
                    <ThemeTile
                      key={theme}
                      theme={theme}
                      selected={selectedThemes.includes(theme)}
                      count={placesByThemes([theme]).length}
                      onToggle={() => toggleTheme(theme)}
                    />
                  ))}
                </div>

                {showRoughDaysPrompt && (
                  <div className="mt-6 border border-orange/30 bg-orange/5 px-5 py-4">
                    <p className="text-sm font-medium text-navy">Roughly how many days?</p>
                    <div className="mt-3">
                      <RoughDaysChips value={draft.roughDays} onChange={setRoughDays} />
                    </div>
                  </div>
                )}

                <div className="mt-6 flex items-center justify-between gap-3">
                  <p className="font-body text-sm text-text-grey tabular-nums">
                    {sortedThemePlaces.length} {sortedThemePlaces.length === 1 ? "place" : "places"} match
                  </p>
                  <select
                    value={themeSort}
                    onChange={(e) => setThemeSort(e.target.value as SortKey)}
                    className="rounded-full border border-navy/15 bg-white px-3.5 py-1.5 font-body text-sm text-navy outline-none focus:border-navy"
                  >
                    <option value="name">Name</option>
                    <option value="duration">Duration</option>
                    <option value="nearest">Nearest first</option>
                  </select>
                </div>

                <div className="mt-4">
                  {sortedThemePlaces.length === 0 ? (
                    <EmptyState
                      label="No places match these themes yet."
                      clearLabel="Clear themes"
                      onClear={() => setSelectedThemes([])}
                    />
                  ) : (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {sortedThemePlaces.map((place) => (
                        <PlaceCard
                          key={place.id}
                          place={place}
                          inCart={draft.cart.includes(place.id)}
                          onAdd={() => handleAddPlace(place.id)}
                          onRemove={() => removePlace(place.id)}
                          internal={internal}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div>
                <PageHeader
                  heading="Choose a destination"
                  subtitle="Search or filter by region to find where to start."
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                />

                {!selectedDestination ? (
                  <>
                    <div className="relative mt-5">
                      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-grey" />
                      <input
                        value={destQuery}
                        onChange={(e) => setDestQuery(e.target.value)}
                        placeholder="Search a destination"
                        className="w-full rounded-xl border border-navy/15 py-2.5 pl-9 pr-3 text-sm text-navy outline-none focus:border-navy"
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setDestRegionFilter("all")}
                        className={cn(
                          "rounded-full border px-3.5 py-1.5 font-body text-sm font-medium transition-colors",
                          destRegionFilter === "all"
                            ? "border-navy bg-navy text-white"
                            : "border-navy/20 text-navy hover:bg-navy/5"
                        )}
                      >
                        All
                      </button>
                      {ALL_VISUAL_REGIONS.map((region) => (
                        <button
                          key={region}
                          type="button"
                          onClick={() => setDestRegionFilter(region)}
                          className={cn(
                            "rounded-full border px-3.5 py-1.5 font-body text-sm font-medium transition-colors",
                            destRegionFilter === region
                              ? "border-navy bg-navy text-white"
                              : "border-navy/20 text-navy hover:bg-navy/5"
                          )}
                        >
                          {REGION_VISUALS[region].label}
                        </button>
                      ))}
                    </div>

                    <div className="mt-6">
                      {destinationResults.length === 0 ? (
                        <EmptyState
                          label={`No destination matches "${destQuery}".`}
                          clearLabel="Clear filters"
                          onClear={() => {
                            setDestQuery("");
                            setDestRegionFilter("all");
                          }}
                        />
                      ) : (
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                          {destinationResults.map(({ destination, visualRegion }) => (
                            <DestinationCard
                              key={destination.id}
                              destination={destination}
                              visualRegion={visualRegion}
                              placeCount={placesForDestination(destination.id).length}
                              onClick={() => setSelectedDestinationId(destination.id)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="mt-5">
                    <div className="flex items-center gap-1.5 font-body text-sm text-text-grey">
                      <button type="button" onClick={() => setSelectedDestinationId(null)} className="hover:text-navy hover:underline">
                        All destinations
                      </button>
                      <ChevronRight size={14} />
                      <span className="text-navy">{selectedDestination.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedDestinationId(null)}
                      className="mt-1 text-sm text-text-grey underline-offset-2 hover:text-navy hover:underline"
                    >
                      Back to destinations
                    </button>

                    <DestinationHeaderStrip
                      destination={selectedDestination}
                      placeCount={destinationPlaces.length}
                      themes={destinationThemes}
                    />

                    <p className="mt-3 font-body text-sm text-text-grey tabular-nums">
                      Typically {selectedDestination.typicalDays} {selectedDestination.typicalDays === 1 ? "day" : "days"} · Best:{" "}
                      {monthsLabel(selectedDestination.bestMonths)}
                    </p>
                    {selectedDestination.rushMonths.length > 0 && (
                      <p className="mt-1 font-body text-sm text-orange">
                        Gets crowded in {monthsLabel(selectedDestination.rushMonths)}.
                      </p>
                    )}

                    {showRoughDaysPrompt && (
                      <div className="mt-5 border border-orange/30 bg-orange/5 px-5 py-4">
                        <p className="text-sm font-medium text-navy">Roughly how many days?</p>
                        <div className="mt-3">
                          <RoughDaysChips value={draft.roughDays} onChange={setRoughDays} />
                        </div>
                      </div>
                    )}

                    <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {destinationPlaces.map((place) => (
                        <PlaceCard
                          key={place.id}
                          place={place}
                          inCart={draft.cart.includes(place.id)}
                          onAdd={() => handleAddPlace(place.id)}
                          onRemove={() => removePlace(place.id)}
                          internal={internal}
                        />
                      ))}
                    </div>

                    {nearbyDestinations.length > 0 && (
                      <div className="mt-8">
                        <h3 className="font-body text-sm font-semibold uppercase tracking-wide text-text-grey">
                          Nearby destinations
                        </h3>
                        <div className="mt-3 grid grid-cols-1 gap-5 sm:grid-cols-2">
                          {nearbyDestinations.map((dest) => {
                            const visualRegion = destinationVisualRegion(
                              dest.region,
                              placesForDestination(dest.id).map((p) => p.themes)
                            );
                            return (
                              <DestinationCard
                                key={dest.id}
                                destination={dest}
                                visualRegion={visualRegion}
                                placeCount={placesForDestination(dest.id).length}
                                onClick={() => setSelectedDestinationId(dest.id)}
                              />
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {viewMode === "map" && (
            <div className="h-[420px] w-full lg:sticky lg:top-20 lg:h-[calc(100vh-7rem)] lg:w-[40%] lg:shrink-0">
              <ExploreMap places={mapPlaces} cartIds={draft.cart} onAdd={handleAddPlace} />
              {mode === "routes" && !previewedRoute && (
                <p className="mt-2 font-body text-xs text-text-grey">
                  Click &ldquo;Preview on map&rdquo; on a route to see its stops here.
                </p>
              )}
            </div>
          )}
        </div>
      </main>

      <AddedToTripToast show={toastKey !== 0} />
      <TripActionBar cartIds={draft.cart} roughDays={draft.roughDays} />
    </div>
  );
}

function DestinationHeaderStrip({
  destination,
  placeCount,
  themes,
}: {
  destination: (typeof DESTINATIONS)[number];
  placeCount: number;
  themes: Theme[];
}) {
  const imageUrl = getDestinationImage(destination.id);
  const visualRegion = destinationVisualRegion(
    destination.region,
    placesForDestination(destination.id).map((p) => p.themes)
  );
  const regionVisual = REGION_VISUALS[visualRegion];

  return (
    <div className="relative mt-4 flex h-32 w-full items-end overflow-hidden rounded-2xl border border-navy/10">
      {imageUrl ? (
        <Image src={imageUrl} alt={destination.name} fill sizes="1200px" className="object-cover" />
      ) : (
        <FallbackVisual icon={MapPin} tintBg={regionVisual.tintBg} tintFg={regionVisual.tintFg} className="absolute inset-0" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/35 to-transparent" />
      <div className="relative z-10 flex w-full flex-wrap items-end justify-between gap-2 p-4">
        <div>
          <h2 className="flex items-baseline gap-2 font-heading text-xl font-bold text-white">
            {destination.name}
            <span className="text-sm font-light text-white/70" style={{ fontFamily: '"Noto Sans Malayalam", var(--font-body)' }}>
              {destination.nameMl}
            </span>
          </h2>
          <span className="font-body text-xs text-white/80 tabular-nums">
            {placeCount} {placeCount === 1 ? "place" : "places"}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {themes.map((theme) => {
            const visual = THEME_VISUALS[theme];
            const Icon = visual.icon;
            return (
              <span
                key={theme}
                className={cn(
                  "flex items-center gap-1 rounded-full px-2.5 py-1 font-body text-[11px] font-medium",
                  visual.tintBg,
                  visual.tintFg
                )}
              >
                <Icon size={11} />
                {THEME_LABELS[theme]}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ label, clearLabel, onClear }: { label: string; clearLabel: string; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white py-14 text-center">
      <Search size={32} className="text-navy/20" strokeWidth={1.5} />
      <p className="font-body text-sm text-text-grey">{label}</p>
      <button
        type="button"
        onClick={onClear}
        className="rounded-full border border-navy/20 px-4 py-1.5 font-body text-sm font-medium text-navy hover:bg-navy/5"
      >
        {clearLabel}
      </button>
    </div>
  );
}
