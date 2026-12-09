"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronUp, FlaskConical, Loader2, MapPin, Navigation, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GeocodedPlace, reverseGeocode } from "@/lib/geocoding";
import { RouteLeg, getRoadRoute } from "@/lib/routing";
import { writeMapPlannerHandoff } from "@/lib/map-planner-handoff";
import { PlannerMap } from "./planner-map";
import { PlaceSearchBox } from "./place-search-box";
import { DestinationsList } from "./destinations-list";
import { TripSummary } from "./trip-summary";
import { TripDurationSelector } from "./trip-duration-selector";
import { TripDatesSelector, diffDaysInclusive } from "./trip-dates-selector";
import { ItineraryPanel, buildLegDurationLookup, generateInitialItinerary, resizeItinerary } from "./itinerary-panel";
import { TripOverview } from "./trip-overview";
import { PlanningStepper, PlanningStage } from "./planning-stepper";
import { ConfirmDialog } from "./confirm-dialog";
import { AddDestinationConfirm } from "./add-destination-confirm";
import { MapPlannerDraft, draftHasContent, loadDraft, saveDraft, clearDraft } from "./draft-storage";
import { PlannerStop, ItineraryDay } from "./types";

type Tab = "plan" | "itinerary" | "review";
type PickMode = "start" | "destination";
type SaveStatus = "idle" | "saving" | "saved";

const PROXIMITY_DEG = 0.0008; // ~80m — close enough to treat as "the same stop"

function toStop(place: GeocodedPlace): PlannerStop {
  return { id: place.id, name: place.name, district: place.district, lat: place.lat, lng: place.lng };
}

/**
 * Map Planner Lab — an isolated prototype for a map-first Organizer trip
 * planner. Lives entirely in this component's React state: nothing here
 * reads or writes any existing Organizer trip-draft storage
 * (lib/listing-draft.ts, lib/user-trips.ts, etc.), any sessionStorage key,
 * or any backend endpoint. Closing or refreshing the tab discards
 * everything, by design, until a decision is made on whether/how to
 * integrate this into the real trip-creation flow.
 *
 * This is a ROAD-ONLY planner (Phase 2) — there is no ferry/boat/water
 * transport concept, UI element, or indicator anywhere in this file or
 * its children. A leg lib/routing.ts can't find a road for is surfaced
 * as "Road route unavailable," nothing more specific than that.
 */
export function MapPlannerLab() {
  const router = useRouter();
  const [start, setStart] = useState<PlannerStop | null>(null);
  const [destinations, setDestinations] = useState<PlannerStop[]>([]);
  const [legs, setLegs] = useState<RouteLeg[]>([]);
  const [routeLoading, setRouteLoading] = useState(false);
  const routeAbortRef = useRef<AbortController | null>(null);

  const [pickMode, setPickMode] = useState<PickMode>("start");
  const [tab, setTab] = useState<Tab>("plan");
  const [feedback, setFeedback] = useState<{ text: string; tone: "info" | "success" } | null>(null);

  const [startLocating, setStartLocating] = useState(false);
  const [startLocationMessage, setStartLocationMessage] = useState<string | null>(null);
  const [startMapLocating, setStartMapLocating] = useState(false);

  const [pendingPin, setPendingPin] = useState<{ lat: number; lng: number } | null>(null);
  const [pendingPlace, setPendingPlace] = useState<GeocodedPlace | null>(null);
  const [pendingGeocoding, setPendingGeocoding] = useState(false);

  const [tripDurationDays, setTripDurationDays] = useState<number | null>(null);
  const [tripStartDate, setTripStartDate] = useState<string | null>(null);
  const [tripEndDate, setTripEndDate] = useState<string | null>(null);
  const [itinerary, setItinerary] = useState<ItineraryDay[] | null>(null);
  const [durationMessage, setDurationMessage] = useState<string | null>(null);
  const [highlightedStopId, setHighlightedStopId] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const draftLoadedRef = useRef(false);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedBadgeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!start) setPickMode("start");
  }, [start]);

  // ---- Draft persistence (frontend-only, this browser only) --------------
  // Restore once on mount, before the autosave effect below is allowed to
  // write anything — otherwise the initial empty state would overwrite a
  // perfectly good saved draft before it's even been read.
  useEffect(() => {
    const draft = loadDraft();
    if (draft && draftHasContent(draft)) {
      setStart(draft.start);
      setDestinations(draft.destinations);
      setTripStartDate(draft.tripStartDate);
      setTripEndDate(draft.tripEndDate);
      setTripDurationDays(draft.tripDurationDays);
      setItinerary(draft.itinerary);
      flash("Restored your saved plan from this device.", "info");
    }
    draftLoadedRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced autosave — fires on any planning change, never on the very
  // first render (before the restore above has had a chance to run).
  useEffect(() => {
    if (!draftLoadedRef.current) return;
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    if (savedBadgeTimeoutRef.current) clearTimeout(savedBadgeTimeoutRef.current);

    if (!draftHasContent({ start, destinations })) {
      setSaveStatus("idle");
      return;
    }

    setSaveStatus("saving");
    saveTimeoutRef.current = setTimeout(() => {
      const draft: Omit<MapPlannerDraft, "version" | "savedAt"> = {
        start,
        destinations,
        tripStartDate,
        tripEndDate,
        tripDurationDays,
        itinerary,
      };
      const ok = saveDraft(draft);
      setSaveStatus(ok ? "saved" : "idle");
      if (ok) savedBadgeTimeoutRef.current = setTimeout(() => setSaveStatus("idle"), 2500);
    }, 500);

    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, destinations, tripStartDate, tripEndDate, tripDurationDays, itinerary]);

  function isDuplicate(lat: number, lng: number, excludeId?: string): boolean {
    const all: PlannerStop[] = [...(start ? [start] : []), ...destinations];
    return all.some((p) => p.id !== excludeId && Math.abs(p.lat - lat) < PROXIMITY_DEG && Math.abs(p.lng - lng) < PROXIMITY_DEG);
  }

  function flash(text: string, tone: "info" | "success" = "success") {
    setFeedback({ text, tone });
    setTimeout(() => setFeedback((f) => (f?.text === text ? null : f)), 3000);
  }

  // ---- Route recomputation ---------------------------------------------
  useEffect(() => {
    const points = [...(start ? [start] : []), ...destinations];
    routeAbortRef.current?.abort();
    if (points.length < 2) {
      setLegs([]);
      setRouteLoading(false);
      return;
    }
    const controller = new AbortController();
    routeAbortRef.current = controller;
    setRouteLoading(true);
    getRoadRoute(points, controller.signal)
      .then((result) => {
        setLegs(result);
        setRouteLoading(false);
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setLegs([]);
        setRouteLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start?.id, start?.lat, start?.lng, destinations.map((d) => d.id).join("-")]);

  // ---- Start location ----------------------------------------------------
  function handleSetStart(place: GeocodedPlace) {
    if (isDuplicate(place.lat, place.lng, start?.id)) {
      flash("That location is already part of this trip.", "info");
      return;
    }
    setStart(toStop(place));
    setStartLocationMessage(null);
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setStartLocationMessage("Your browser doesn't support location access — search for your starting point instead.");
      return;
    }
    setStartLocating(true);
    setStartLocationMessage(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const place = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
          handleSetStart(place);
        } catch {
          setStartLocationMessage("Couldn't identify a place at your current location. Try searching instead.");
        } finally {
          setStartLocating(false);
        }
      },
      (err) => {
        setStartLocating(false);
        setStartLocationMessage(
          err.code === err.PERMISSION_DENIED
            ? "Location access was denied. You can still set your starting point by searching or tapping the map."
            : "We couldn't access your location right now. Try searching or tapping the map instead."
        );
      },
      { timeout: 10000 }
    );
  }

  // ---- Destinations --------------------------------------------------------
  function handleAddDestinationFromSearch(place: GeocodedPlace) {
    if (isDuplicate(place.lat, place.lng)) {
      flash("That location is already part of this trip.", "info");
      return;
    }
    setDestinations((prev) => [...prev, toStop(place)]);
    flash(`${place.name} added to your trip.`);
  }

  function handleMapClick(lat: number, lng: number) {
    if (pickMode === "start") {
      setStartMapLocating(true);
      reverseGeocode(lat, lng)
        .then((place) => handleSetStart(place))
        .catch(() => setStartLocationMessage("Couldn't identify a place there. Try again or search instead."))
        .finally(() => setStartMapLocating(false));
      return;
    }

    if (isDuplicate(lat, lng)) {
      flash("That location is already part of this trip.", "info");
      return;
    }
    setPendingPin({ lat, lng });
    setPendingPlace(null);
    setPendingGeocoding(true);
    reverseGeocode(lat, lng)
      .then((place) => setPendingPlace(place))
      .catch(() => setPendingPlace(null))
      .finally(() => setPendingGeocoding(false));
  }

  function handleConfirmPendingDestination(place: GeocodedPlace) {
    if (isDuplicate(place.lat, place.lng)) {
      setPendingPin(null);
      flash("That location is already part of this trip.", "info");
      return;
    }
    setDestinations((prev) => [...prev, toStop(place)]);
    setPendingPin(null);
    setPendingPlace(null);
    flash(`${place.name} added to your trip.`);
  }

  function handleRemoveDestination(id: string) {
    const removed = destinations.find((d) => d.id === id);
    setDestinations((prev) => prev.filter((d) => d.id !== id));
    setItinerary((prev) => (prev ? prev.map((day) => ({ ...day, items: day.items.filter((i) => i.stopId !== id) })) : prev));
    if (highlightedStopId === id) setHighlightedStopId(null);
    if (removed) flash(`${removed.name} removed from your trip.`, "info");
  }

  function handleReorderDestinations(next: PlannerStop[]) {
    setDestinations(next);
    flash("Destination order updated — route recalculating.", "info");
  }

  // ---- Trip duration & dates -------------------------------------------------
  /** Shared by both the plain day-count presets and the date pickers —
   *  whichever one changes the day count, the same resize logic runs so
   *  an existing itinerary is never silently dropped either way. */
  function applyDuration(days: number) {
    setTripDurationDays(days);
    if (itinerary) {
      const { days: resized, message } = resizeItinerary(itinerary, days);
      setItinerary(resized);
      if (message) {
        setDurationMessage(message);
        setTimeout(() => setDurationMessage((m) => (m === message ? null : m)), 6000);
      }
    }
  }

  function handleDurationChange(days: number) {
    // An explicit preset click is the Organizer choosing an abstract
    // duration instead of concrete dates — clear any dates already set
    // so the two controls never silently disagree with each other.
    if (tripStartDate || tripEndDate) {
      setTripStartDate(null);
      setTripEndDate(null);
    }
    applyDuration(days);
  }

  function handleDatesChange(nextStart: string | null, nextEnd: string | null) {
    setTripStartDate(nextStart);
    setTripEndDate(nextEnd);
    if (nextStart && nextEnd && nextEnd >= nextStart) {
      applyDuration(diffDaysInclusive(nextStart, nextEnd));
    }
  }

  // ---- New trip / reset ----------------------------------------------------
  function handleResetConfirmed() {
    routeAbortRef.current?.abort();
    setStart(null);
    setDestinations([]);
    setLegs([]);
    setRouteLoading(false);
    setPickMode("start");
    setTab("plan");
    setTripDurationDays(null);
    setTripStartDate(null);
    setTripEndDate(null);
    setItinerary(null);
    setDurationMessage(null);
    setHighlightedStopId(null);
    setPendingPin(null);
    setPendingPlace(null);
    setStartLocationMessage(null);
    clearDraft();
    setSaveStatus("idle");
    setResetConfirmOpen(false);
    setMobileSheetOpen(false);
    flash("Started a new trip — the previous plan was cleared from this device.", "info");
  }

  // ---- Hand off to the real Organizer flow -------------------------------
  // Writes a one-shot envelope (lib/map-planner-handoff.ts) and navigates to
  // the real Destinations step, which consumes it on mount. This plan's own
  // draft here is left untouched — "Use This Plan" hands off a copy, it
  // doesn't move or clear anything in Map Planner Lab.
  function handleUseThisPlan() {
    if (!start || destinations.length === 0) return;
    const result = writeMapPlannerHandoff({
      start: { id: start.id, name: start.name, district: start.district, lat: start.lat, lng: start.lng },
      destinations: destinations.map((d) => ({ id: d.id, name: d.name, district: d.district, lat: d.lat, lng: d.lng })),
      startDate: tripStartDate,
      endDate: tripEndDate,
    });
    if (result.status !== "ok") {
      flash(
        result.status === "invalid" ? result.reason : "Could not hand off this plan. Please try again.",
        "info"
      );
      return;
    }
    router.push("/trips/create/destinations");
  }

  const legLookup = buildLegDurationLookup(start, destinations, legs);

  // ---- Planning-stage progress (derived, never stored) ----------------------
  const stageCompleted: Record<PlanningStage, boolean> = {
    start: start !== null,
    destinations: destinations.length > 0,
    route: legs.length > 0,
    days: itinerary !== null,
    review: false,
  };
  const currentStage: PlanningStage =
    tab === "review" ? "review" : tab === "itinerary" ? "days" : !start ? "start" : destinations.length === 0 ? "destinations" : "route";

  function goToStage(stage: PlanningStage) {
    if (stage === "review") setTab("review");
    else if (stage === "days") setTab("itinerary");
    else setTab("plan");
  }

  const sidePanel = (
    <div className="flex h-full flex-col gap-5">
      <PlanningStepper current={currentStage} completed={stageCompleted} onSelect={goToStage} />

      <div className="flex gap-1.5 rounded-xl bg-navy/5 p-1">
        {(["plan", "itinerary", "review"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex-1 rounded-lg px-3 py-2 font-body text-sm font-semibold transition-colors ${
              tab === t ? "bg-white text-navy shadow-sm" : "text-navy/60 hover:text-navy"
            }`}
          >
            {t === "plan" ? "Plan Route" : t === "itinerary" ? "Itinerary" : "Review"}
          </button>
        ))}
      </div>

      {tab === "plan" ? (
        <div className="flex flex-col gap-5 overflow-y-auto pb-2">
          <div>
            <p className="mb-2 flex items-center gap-1.5 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
              <MapPin size={12} className="text-navy" /> Starting Location
            </p>
            {start ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-navy/15 bg-navy/[0.03] px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-body text-sm font-semibold text-navy">{start.name}</p>
                  <p className="truncate font-body text-xs text-text-grey">{start.district}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setStart(null)}
                  aria-label="Change starting location"
                  className="shrink-0 font-body text-xs font-semibold text-orange underline underline-offset-2"
                >
                  Change
                </button>
              </div>
            ) : (
              <p className="font-body text-xs text-text-grey">Search below, use your current location, or tap the map.</p>
            )}

            {!start && (
              <div className="mt-2.5">
                <PlaceSearchBox
                  placeholder="Search a starting city or landmark..."
                  onSelect={handleSetStart}
                  onUseCurrentLocation={handleUseCurrentLocation}
                  locating={startLocating}
                  locationMessage={startLocationMessage}
                />
              </div>
            )}

            <div className="mt-2.5 flex gap-1.5">
              <button
                type="button"
                onClick={() => setPickMode("start")}
                className={`flex-1 rounded-lg border px-2.5 py-1.5 font-body text-xs font-medium transition-colors ${
                  pickMode === "start" ? "border-navy bg-navy text-white" : "border-navy/15 text-navy/70 hover:bg-navy/5"
                }`}
              >
                Tap map: set start
              </button>
              <button
                type="button"
                onClick={() => setPickMode("destination")}
                className={`flex-1 rounded-lg border px-2.5 py-1.5 font-body text-xs font-medium transition-colors ${
                  pickMode === "destination" ? "border-orange bg-orange text-white" : "border-navy/15 text-navy/70 hover:bg-navy/5"
                }`}
              >
                Tap map: add stop
              </button>
            </div>
            {startMapLocating && <p className="mt-1.5 font-body text-xs text-text-grey">Locating tapped point...</p>}
          </div>

          <div>
            <p className="mb-2 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Add Destinations</p>
            <PlaceSearchBox placeholder="Search a place or landmark to add..." onSelect={handleAddDestinationFromSearch} />
          </div>

          <div>
            <p className="mb-2 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
              Destinations {destinations.length > 0 && `(${destinations.length})`}
            </p>
            <DestinationsList
              destinations={destinations}
              onReorder={handleReorderDestinations}
              onRemove={handleRemoveDestination}
              selectedId={highlightedStopId}
              onSelect={(id) => setHighlightedStopId((prev) => (prev === id ? null : id))}
            />
          </div>

          <div>
            <p className="mb-2 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Trip Dates</p>
            <TripDatesSelector startDate={tripStartDate} endDate={tripEndDate} onChange={handleDatesChange} />
          </div>

          <div>
            <p className="mb-2 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
              Trip Duration {(tripStartDate || tripEndDate) && <span className="normal-case text-text-grey/70">(set by your dates above)</span>}
            </p>
            <TripDurationSelector value={tripDurationDays} onChange={handleDurationChange} />
            {durationMessage && <p className="mt-1.5 font-body text-xs text-navy/70">{durationMessage}</p>}
          </div>

          {feedback && (
            <p
              role="status"
              className={`rounded-lg px-3 py-2 font-body text-xs ${
                feedback.tone === "success" ? "bg-mint/20 text-navy" : "bg-navy/5 text-navy/70"
              }`}
            >
              {feedback.text}
            </p>
          )}

          <TripSummary start={start} destinations={destinations} legs={legs} loading={routeLoading} plannedDays={tripDurationDays} />
        </div>
      ) : tab === "itinerary" ? (
        <div className="flex flex-col gap-4 overflow-y-auto pb-2">
          {itinerary === null ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-navy/20 px-5 py-10 text-center">
              <Sparkles size={22} className="text-orange" />
              <p className="font-body text-sm text-text-grey">
                {destinations.length === 0
                  ? "Add at least one destination first, then generate a suggested day-wise plan."
                  : "Generate a basic suggested day-wise itinerary, spread across your trip duration using estimated driving times — fully editable afterward."}
              </p>
              <Button
                type="button"
                variant="accent"
                size="sm"
                disabled={destinations.length === 0}
                onClick={() => setItinerary(generateInitialItinerary(destinations, legs, tripDurationDays ?? Math.ceil(destinations.length / 2)))}
              >
                Generate Itinerary
              </Button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="font-body text-xs text-text-grey">
                  A suggestion based on your destinations and estimated driving times — not an optimized route. Reorder,
                  retime, or move anything below.
                </p>
                <button
                  type="button"
                  onClick={() => setItinerary(generateInitialItinerary(destinations, legs, tripDurationDays ?? itinerary.length))}
                  className="shrink-0 font-body text-xs font-semibold text-orange underline underline-offset-2"
                >
                  Regenerate
                </button>
              </div>
              <ItineraryPanel
                destinations={destinations}
                days={itinerary}
                onChange={setItinerary}
                legLookup={legLookup}
                startId={start?.id ?? null}
                tripStartDate={tripStartDate}
              />
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4 overflow-y-auto pb-2">
          <TripOverview
            start={start}
            destinations={destinations}
            legs={legs}
            loading={routeLoading}
            tripStartDate={tripStartDate}
            tripEndDate={tripEndDate}
            tripDurationDays={tripDurationDays}
            itinerary={itinerary}
            legLookup={legLookup}
          />

          <div className="flex flex-col gap-1.5 border-t border-navy/10 pt-4">
            {(!start || destinations.length === 0) && (
              <p className="font-body text-xs text-text-grey">
                Set a starting point and at least one destination to continue.
              </p>
            )}
            <Button
              type="button"
              variant="accent"
              size="md"
              disabled={!start || destinations.length === 0}
              onClick={handleUseThisPlan}
            >
              Use This Plan &rarr;
            </Button>
            <p className="font-body text-[11px] text-text-grey">
              Carries your route and dates into the real trip-creation flow. Destinations start as 1-night stays you can
              adjust there.
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white">
      <header className="flex shrink-0 items-center justify-between border-b border-navy/10 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <Link href="/" className="font-heading text-lg font-bold text-navy">
            TripConsole
          </Link>
          <span className="flex items-center gap-1 rounded-full bg-orange/10 px-2.5 py-1 font-body text-[11px] font-semibold uppercase tracking-wide text-orange">
            <FlaskConical size={11} /> Map Planner Lab &middot; Prototype
          </span>
        </div>
        <div className="flex items-center gap-3">
          {saveStatus !== "idle" && (
            <span className="hidden items-center gap-1.5 font-body text-xs text-text-grey sm:flex">
              {saveStatus === "saving" ? (
                <>
                  <Loader2 size={12} className="animate-spin" /> Saving&hellip;
                </>
              ) : (
                <>
                  <Check size={12} className="text-mint" /> Saved on this device
                </>
              )}
            </span>
          )}
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="shrink-0 font-body text-xs font-semibold text-navy/60 hover:text-destructive"
          >
            New Trip
          </button>
          <Link href="/trips/create/destinations" className="shrink-0 font-body text-xs font-medium text-navy/60 hover:text-navy">
            <span className="hidden sm:inline">Back to trip planning</span>
            <span className="sm:hidden">Back</span>
          </Link>
        </div>
      </header>

      <div className="relative flex flex-1 overflow-hidden">
        <aside className="hidden w-[380px] shrink-0 overflow-y-auto border-r border-navy/10 p-5 lg:block">{sidePanel}</aside>

        <main className="relative flex-1">
          <PlannerMap
            start={start}
            destinations={destinations}
            legs={legs}
            pendingPin={pendingPin}
            pickMode={pickMode === "destination" ? "destination" : "none"}
            onMapClick={handleMapClick}
            highlightedStopId={highlightedStopId}
            onSelectStop={(id) => setHighlightedStopId((prev) => (prev === id ? null : id))}
          />

          <div className="pointer-events-none absolute left-1/2 top-4 z-[500] flex -translate-x-1/2 flex-col items-center gap-2 px-4">
            <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 font-body text-xs font-semibold text-navy shadow-md backdrop-blur">
              {pickMode === "start" ? (
                <>
                  <Navigation size={13} className="text-navy" /> Tap the map to set your starting point
                </>
              ) : (
                <>
                  <MapPin size={13} className="text-orange" /> Tap the map to add a destination
                </>
              )}
            </div>
            {routeLoading && (
              <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-navy px-3.5 py-1.5 font-body text-[11px] font-semibold text-white shadow-md">
                <Loader2 size={12} className="animate-spin" /> Calculating road route...
              </div>
            )}
          </div>
        </main>

        {/* Mobile bottom sheet — collapsed summary bar by default, expands
           to the full planning/itinerary panel. The map stays usable and
           visible behind it either way. */}
        <div className="absolute inset-x-0 bottom-0 z-[600] lg:hidden">
          {!mobileSheetOpen ? (
            <button
              type="button"
              onClick={() => setMobileSheetOpen(true)}
              className="flex w-full items-center justify-between gap-3 border-t border-navy/10 bg-white px-5 py-4 text-left shadow-[0_-4px_16px_rgba(0,0,0,0.08)]"
            >
              <span className="font-body text-sm text-navy">
                {start ? <span className="font-semibold">{start.name}</span> : "No start set"} &middot; {destinations.length} stop
                {destinations.length === 1 ? "" : "s"}
              </span>
              <ChevronUp size={18} className="shrink-0 text-navy/50" />
            </button>
          ) : (
            <div className="flex h-[78vh] flex-col rounded-t-2xl border-t border-navy/10 bg-white shadow-[0_-8px_24px_rgba(0,0,0,0.12)]">
              <div className="flex shrink-0 items-center justify-between border-b border-navy/10 px-5 py-3">
                <span className="h-1 w-10 rounded-full bg-navy/15" />
                <button type="button" onClick={() => setMobileSheetOpen(false)} aria-label="Collapse" className="flex h-7 w-7 items-center justify-center rounded-full text-navy/50 hover:bg-navy/5">
                  <X size={15} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5">{sidePanel}</div>
            </div>
          )}
        </div>
      </div>

      {pendingPin && (
        <AddDestinationConfirm
          pin={pendingPin}
          place={pendingPlace}
          geocoding={pendingGeocoding}
          onConfirm={handleConfirmPendingDestination}
          onCancel={() => {
            setPendingPin(null);
            setPendingPlace(null);
          }}
        />
      )}

      {resetConfirmOpen && (
        <ConfirmDialog
          title="Start a new trip?"
          description="This clears your starting point, destinations, dates, and itinerary from this device — including the saved plan. This can't be undone."
          confirmLabel="Start new trip"
          onConfirm={handleResetConfirmed}
          onCancel={() => setResetConfirmOpen(false)}
        />
      )}
    </div>
  );
}
