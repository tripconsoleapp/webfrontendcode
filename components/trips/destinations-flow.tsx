"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, Reorder, useReducedMotion, type Variants } from "motion/react";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Check,
  Compass,
  Flag,
  MapPinned,
  Navigation,
  Route,
  Sparkles,
  X,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { CreateStepper } from "@/components/trips/create-stepper";
import { RouteMap } from "@/components/trips/route-map";
import { AddDestinationDrawer } from "@/components/trips/add-destination-drawer";
import { DiscoveryEngine } from "@/components/trips/discovery/discovery-engine";
import { ThemePlanner } from "@/components/trips/discovery/theme-planner";
import { clearThemeAutoPlan, hasThemeAutoPlan, takeThemePicks, useSelectedTripTheme } from "@/lib/trip-theme-store";
import { inRouteOrder, suggestionToStop } from "@/lib/theme-route";
import {
  DestinationStop,
  DestinationStopCard,
  StartStopCard,
} from "@/components/trips/itinerary-stop-card";
import { KeralaLocation, formatDuration, getKeralaLocation } from "@/lib/kerala-locations";
import { GeocodedPlace, isWithinKeralaBounds, reverseGeocode } from "@/lib/geocoding";
import { useRoadRoute } from "@/lib/use-road-route";
import { PILGRIMAGE_DESTINATIONS } from "@/lib/pilgrimage-destinations";
import { resolveCanonicalDestinationId } from "@/lib/destination-resolution";
import { getBackendTripId, getBasicsSummary, getDestinationsSummary, getReviewReturnHref, saveDestinationsSummary } from "@/lib/listing-draft";
import { mergeMapPlannerDatesIntoBasics, readAndConsumeMapPlannerHandoff } from "@/lib/map-planner-handoff";
import { useTripMode } from "@/lib/use-trip-mode";
import { resolveTemplateRouteById } from "@/lib/template-route";
import { useAuth } from "@/lib/auth-context";
import { ApiError } from "@/lib/api-client";
import { FormError } from "@/components/ui/form-error";
import {
  backendDestinationToStop,
  createDestination,
  deleteDestination,
  listDestinations,
  reorderDestinations as reorderDestinationsApi,
  updateDestination,
  type BackendDestination,
} from "@/lib/destination-api";

// Same inclusive-day convention as trip-basics-form.tsx's formatDurationLabel
// and the Map Planner Lab's diffDaysInclusive — Dec 5 to Dec 5 is 1 day.
// Returns null when either date is missing or the range is invalid, so an
// incomplete or invalid Basics range never produces a misleading count.
function inclusiveDayCount(start: string, end: string): number | null {
  if (!start || !end || end < start) return null;
  const days = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1;
  return days > 0 ? days : null;
}

/** `visitMinutes`/`visitMinutesIsEstimate` aren't sent to the backend (see
 *  destination-api.ts — `stayDurationHours` is nights-only and would corrupt
 *  hotel-night math if repurposed), so a backend-restored stop never carries
 *  them. This recovers whatever was last saved locally for the same stop
 *  (matched by `backendId` first, falling back to `id` for a stop that
 *  predates `backendId` being persisted) so a restore doesn't silently reset
 *  an edited visit duration back to the default estimate. A stop with
 *  nothing saved locally (first-ever load, cleared storage, or a genuinely
 *  legacy draft) simply keeps `backendDestinationToStop`'s own default. */
function withSavedVisitDuration(
  stop: DestinationStop,
  savedStops: { id: string; backendId?: string; visitMinutes?: number; visitMinutesIsEstimate?: boolean }[]
): DestinationStop {
  const saved = savedStops.find(
    (s) => (stop.backendId && s.backendId === stop.backendId) || s.id === stop.id
  );
  if (!saved || saved.visitMinutes === undefined) return stop;
  return {
    ...stop,
    visitMinutes: saved.visitMinutes,
    visitMinutesIsEstimate: saved.visitMinutesIsEstimate ?? false,
  };
}

function hydrateBackendRows(
  rows: BackendDestination[],
  savedStops: { id: string; backendId?: string; visitMinutes?: number; visitMinutesIsEstimate?: boolean }[]
): DestinationStop[] {
  return rows.map(backendDestinationToStop).map((stop) => withSavedVisitDuration(stop, savedStops));
}

function MetricValue({ value }: { value: string }) {
  return (
    <AnimatePresence mode="wait">
      <motion.span
        key={value}
        initial={{ opacity: 0, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -3 }}
        transition={{ duration: 0.18 }}
        className="inline-block font-semibold text-navy"
      >
        {value}
      </motion.span>
    </AnimatePresence>
  );
}

/** A suggested place comes with suggested nights, but a trip that starts and
 *  ends on the same day has none. Nights can still be added by editing the
 *  stop. */
function asDayVisitOnOneDayTrip(stop: DestinationStop): DestinationStop {
  const basics = getBasicsSummary();
  const oneDay = Boolean(basics?.startDate) && basics?.startDate === basics?.endDate;
  return oneDay ? { ...stop, nights: 0, overnight: false } : stop;
}

export function DestinationsFlow({
  startId,
  startLabel,
  startDistrict,
  startLat,
  startLng,
  templateId,
  templateName,
  tripId,
}: {
  /** Legacy path: a KERALA_LOCATIONS id, still sent by Template Review's
   *  "Edit Route" link (lib/template-route.ts resolves templates against
   *  that fixed list). Takes priority when present. */
  startId?: string;
  /** Real path: a freely geocoded place from the shared location picker
   *  (components/trips/location-picker.tsx) — used whenever `startId`
   *  isn't, i.e. every fresh "Start from Scratch" visit. */
  startLabel?: string;
  startDistrict?: string;
  startLat?: number;
  startLng?: number;
  templateId?: string;
  templateName?: string;
  /** The `?tripId=` query param from a dashboard "Continue Setup" link —
   *  forwarded to CreateStepper. See create-stepper.tsx. */
  tripId?: string;
}) {
  const router = useRouter();
  const shouldReduce = useReducedMotion();
  const { mode } = useTripMode();
  const { authedFetch } = useAuth();

  const legacyStart = startId ? getKeralaLocation(startId) : undefined;
  // Shared by the handoff-consumption and start-restoration effects below —
  // an explicit startId/startLabel (a fresh navigation from the location
  // page, or a template/legacy "Edit Route" link) always outranks both a
  // pending handoff and a previously-saved summary.
  const hasExplicitStart = Boolean(legacyStart) || Boolean(startLabel);

  // Phase C.2 — session-local override set only by a successful "Set
  // starting point" tap — takes priority over every other startLocation
  // source below (legacyStart/handoffStart/restoredStart/fallback), since
  // it's the most recent explicit action the organizer can take in this
  // visit. Declared up here (rather than alongside the other map-pick
  // state further down) because `startLocation`'s derivation below needs
  // it. Resets to null on a fresh mount, same as every other piece of
  // local state here; a change to it flows through the existing
  // `startLocation` derivation and the already-accepted C.1 save effect
  // persists it exactly like any other start change, so a refresh restores
  // it the same way C.1 already restores a URL- or handoff-provided start.
  const [customStart, setCustomStart] = useState<KeralaLocation | null>(null);

  // Only set for a Start-from-Scratch trip that already has a real backend
  // Trip (see trip-basics-form.tsx) — null for Template/Pilgrimage/Join
  // Scheduled Trip drafts, which never persist destinations in this phase
  // and behave exactly as before every `backendTripId &&` guard below.
  const [backendTripId, setBackendTripId] = useState<string | null>(null);
  // Read once on mount, same pattern as backendTripId below — this screen
  // never edits Basics' dates, it only compares against whatever was last
  // saved there (lib/listing-draft.ts), so there is no second date store.
  const [basicsDates, setBasicsDates] = useState<{ startDate: string; endDate: string } | null>(null);
  // Set only when a Map Planner handoff is consumed on mount and no explicit
  // start was already given via props — never overrides a real startId/
  // startLabel. See the handoff-consumption effect below.
  const [handoffStart, setHandoffStart] = useState<KeralaLocation | null>(null);
  // Phase C.1 — restores a freely-picked start that survived into a
  // previous visit's saved DestinationsSummary (lib/listing-draft.ts),
  // so a page refresh doesn't silently fall back to the Kochi default.
  // Set only when there's no explicit startId/startLabel (same guard as
  // handoffStart) and the saved coordinates pass validation — see the
  // restoration effect below. Lowest priority of the three overrides: a
  // fresh handoff is a more recent, explicit user action than whatever
  // was last persisted, so it must win if both are somehow present.
  const [restoredStart, setRestoredStart] = useState<KeralaLocation | null>(null);
  // True immediately whenever there's an explicit start (nothing to check);
  // otherwise flips true once the restoration effect below has run exactly
  // once. The save effect (further down) waits on this so it can never
  // overwrite a correct saved start with the provisional Kochi/startLabel
  // fallback before restoration has had its one chance to apply — without
  // this, that premature write would corrupt the very data restoration
  // reads, since both read/write the same sessionStorage key.
  const [startRestorationChecked, setStartRestorationChecked] = useState(hasExplicitStart);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [drawerSubmitting, setDrawerSubmitting] = useState(false);
  const reorderSyncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startLocation: KeralaLocation = customStart ?? legacyStart ?? handoffStart ?? restoredStart ?? {
    id: "start",
    name: startLabel || "Kochi",
    district: startDistrict || "Kerala",
    x: 0,
    y: 0,
    lat: startLat ?? 9.9312,
    lng: startLng ?? 76.2673,
  };

  const fromTemplate = Boolean(templateId);
  const [destinations, setDestinations] = useState<DestinationStop[]>(
    fromTemplate ? (resolveTemplateRouteById(templateId)?.stops ?? []) : []
  );
  // One-time snapshot of whatever was actually persisted before this mount —
  // taken synchronously during the initial render, so it's unaffected by
  // this component's own save effect (below) firing on every `destinations`
  // change, including its very first run with an empty array while backend
  // hydration is still in flight. The backend-hydration effect reads this
  // (not a fresh getDestinationsSummary() call) to recover a stop's
  // visitMinutes/visitMinutesIsEstimate, which aren't stored on the backend.
  const [initialSavedStops] = useState(() => getDestinationsSummary()?.stops ?? []);
  const [bannerVisible, setBannerVisible] = useState(fromTemplate);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [discoveryOpen, setDiscoveryOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const tripTheme = useSelectedTripTheme();

  // A trip started from a theme without choosing places lands here with the
  // theme planner open. Chosen places are added by addThemePicks below.
  useEffect(() => {
    if (!hasThemeAutoPlan()) return;
    const t = setTimeout(() => {
      clearThemeAutoPlan();
      setThemeOpen(true);
    }, 400);
    return () => clearTimeout(t);
  }, []);

  // Optional, additive map-tap-to-add path (Phase B) — off by default, and
  // the map's onMapClick prop (Phase A, components/trips/route-map.tsx) is
  // only ever passed while this is on, so leaving it off reproduces today's
  // behavior exactly. Mirrors Map Planner Lab's own "Tap map: add stop"
  // toggle (components/map-planner-lab/map-planner-lab.tsx) rather than
  // inventing a new interaction pattern.
  const [mapPickModeOn, setMapPickModeOn] = useState(false);
  const [mapPickedPlace, setMapPickedPlace] = useState<GeocodedPlace | null>(null);
  const [mapPickGeocoding, setMapPickGeocoding] = useState(false);
  const [mapPickError, setMapPickError] = useState<string | null>(null);

  // Phase C.2 — a second, mutually exclusive map-pick mode for changing the
  // starting location itself, reusing the same Phase A onMapClick prop as
  // mapPickModeOn above. Off by default; the two toggle handlers below (on
  // the buttons rendered over the map) always turn the other mode off when
  // turning this one on, so they can never both be true at once.
  const [startPickModeOn, setStartPickModeOn] = useState(false);
  const [startPickGeocoding, setStartPickGeocoding] = useState(false);
  const [startPickError, setStartPickError] = useState<string | null>(null);
  const [startPickWarning, setStartPickWarning] = useState<string | null>(null);
  // Aborts a still-in-flight reverse-geocode lookup when a newer tap comes
  // in, so a slow, stale response can never land after (and overwrite) a
  // more recent selection — see handleMapTapToSetStart.
  const startPickRequestRef = useRef<AbortController | null>(null);

  /** Puts the places chosen on /trips/new/theme on the route, nearest next
   *  first, saving each to the backend trip when there is one. */
  async function addThemePicks(tripId: string | null) {
    const failed: string[] = [];
    for (const pick of inRouteOrder(takeThemePicks(), startLocation)) {
      let stop = asDayVisitOnOneDayTrip(suggestionToStop(pick));
      stop = { ...stop, id: resolveCanonicalDestinationId(stop) };
      if (tripId) {
        try {
          // One at a time, so the backend keeps this order.
          stop.backendId = (await createDestination(tripId, stop, authedFetch)).id;
        } catch {
          failed.push(stop.name);
          continue;
        }
      }
      setDestinations((current) => (current.some((d) => d.id === stop.id) ? current : [...current, stop]));
    }
    if (failed.length > 0) setSyncError(`Couldn't add ${failed.join(", ")}. Please add them again from your theme's places.`);
  }

  // Backend is the authoritative source once a trip has been created — on
  // mount, recover whatever was already persisted (e.g. after a refresh) and
  // hydrate the visible list from it. No-op for template/pilgrimage/
  // scheduled drafts (no backendTripId), so this never touches their
  // in-memory-only behavior.
  useEffect(() => {
    const basics = getBasicsSummary();
    if (basics) setBasicsDates({ startDate: basics.startDate, endDate: basics.endDate });
  }, []);

  // Consumes a pending Map Planner handoff exactly once, if one is waiting
  // (lib/map-planner-handoff.ts). There is currently no button or link that
  // writes one — this only wires up what happens if/when a future "Use This
  // Plan" action does. Never overwrites a start already given via props,
  // and never overwrites destinations already present (template prefill or
  // a route already built on this visit) — it only fills in when both are
  // still empty, so re-visiting this page after adding stops can't lose
  // them to a stale handoff.
  useEffect(() => {
    const result = readAndConsumeMapPlannerHandoff();
    if (result.status !== "ok") return;
    const { handoff } = result;

    if (!hasExplicitStart) {
      setHandoffStart({
        id: resolveCanonicalDestinationId(handoff.start),
        name: handoff.start.name,
        district: handoff.start.district,
        x: 0,
        y: 0,
        lat: handoff.start.lat,
        lng: handoff.start.lng,
      });
    }

    if (handoff.destinations.length > 0) {
      setDestinations((current) =>
        current.length > 0
          ? current
          : handoff.destinations.map((d) => ({
              id: resolveCanonicalDestinationId(d),
              name: d.name,
              district: d.district,
              x: 0,
              y: 0,
              lat: d.lat,
              lng: d.lng,
              nights: d.nights,
              overnight: d.overnight,
            }))
      );
    }

    const mergeResult = mergeMapPlannerDatesIntoBasics(handoff.startDate, handoff.endDate);
    if (mergeResult.status === "merged") {
      setBasicsDates({ startDate: mergeResult.startDate, endDate: mergeResult.endDate });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Phase C.1 — restores a freely-picked start (district + coordinates)
  // from the previous visit's saved DestinationsSummary (lib/listing-draft.ts),
  // so refreshing this page with no startId/startLabel in the URL doesn't
  // silently fall back to the Kochi default. Never applied over an explicit
  // startId/startLabel, and the saved coordinates are validated before use —
  // an invalid, non-finite, or out-of-Kerala-bounds value is treated the
  // same as "nothing saved" rather than trusted as-is or substituted with a
  // guess.
  useEffect(() => {
    if (hasExplicitStart) return;
    const summary = getDestinationsSummary();
    const { startLocationId: id, startLocationName: name, startLocationDistrict: district, startLocationLat: lat, startLocationLng: lng } = summary ?? {};
    const valid =
      Boolean(name) &&
      typeof lat === "number" &&
      typeof lng === "number" &&
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      isWithinKeralaBounds(lat, lng);
    if (valid && name && typeof lat === "number" && typeof lng === "number") {
      setRestoredStart({ id: id || "start", name, district: district || "Kerala", x: 0, y: 0, lat, lng });
    }
    // Runs exactly once, whether or not a valid start was found — the save
    // effect below is waiting on this, not on restoredStart itself, so a
    // visit with nothing to restore still unblocks it (and falls through to
    // today's Kochi/startLabel fallback exactly as before this phase).
    setStartRestorationChecked(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const tripId = getBackendTripId();
    setBackendTripId(tripId);
    if (!tripId) {
      addThemePicks(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const rows = await listDestinations(tripId, authedFetch);
        if (!cancelled && rows.length > 0) {
          setDestinations(hydrateBackendRows(rows, initialSavedStops));
        }
        // After the saved list has loaded, so it can't overwrite these.
        if (!cancelled) await addThemePicks(tripId);
      } catch {
        // A failed background hydration isn't shown as a user-facing error —
        // the organizer just continues with an empty/local list and any
        // subsequent add/edit/remove still reports its own success/failure.
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allStops: KeralaLocation[] = useMemo(
    () => [startLocation, ...destinations],
    [startLocation, destinations]
  );

  // Downstream steps (Services → Transport/Hotel) show route context like
  // "Kochi → Munnar" and derive which destinations need accommodation from
  // `stops`. Phase 1 of the duration/visit-time rework: `stops` now keeps
  // every destination, day visits included — hotel/meal/activity/itinerary
  // generation still only ever acted on `nights > 0` stops, so
  // `useTripContext`'s `stops` re-applies that same filter at the boundary
  // those generators read from, keeping their input byte-identical to
  // before this change (see lib/use-trip-context.ts).
  useEffect(() => {
    // Phase C.1 — never persist the provisional Kochi/startLabel fallback
    // before the one-time restoration check (above) has run; otherwise that
    // premature write would corrupt the very saved start restoration reads
    // on this same mount. Skipped entirely (fires on the very first render)
    // whenever there's an explicit start, so that path is unaffected.
    if (!startRestorationChecked) return;
    const lastStop = destinations[destinations.length - 1];
    saveDestinationsSummary({
      routeLabel: lastStop
        ? `${startLocation.name} → ${lastStop.name}`
        : startLocation.name,
      stops: destinations.map((d) => ({
        id: d.id,
        name: d.name,
        nights: d.nights,
        overnight: d.overnight,
        visitMinutes: d.visitMinutes,
        visitMinutesIsEstimate: d.visitMinutesIsEstimate,
        lat: d.lat,
        lng: d.lng,
        backendId: d.backendId,
      })),
      startLocationId: startLocation.id,
      startLocationName: startLocation.name,
      startLocationDistrict: startLocation.district,
      // Guards against the one way a malformed startLat/startLng query
      // param could reach here as NaN (Number("abc") ?? fallback is still
      // NaN, since ?? only substitutes null/undefined) — never persist a
      // non-finite coordinate for a later visit to try to restore.
      startLocationLat: Number.isFinite(startLocation.lat) ? startLocation.lat : undefined,
      startLocationLng: Number.isFinite(startLocation.lng) ? startLocation.lng : undefined,
    });
  }, [startLocation, destinations, startRestorationChecked]);

  const nightsTotal = destinations.reduce((sum, d) => sum + d.nights, 0);

  // Non-blocking signal only — the itinerary and hotel stays (lib/itinerary.ts,
  // lib/hotel-stays.ts) keep deriving every date from destination nights
  // exactly as before; this never adjusts dates or nights automatically.
  // Skipped whenever either side is incomplete: no valid Basics date range,
  // or no destinations selected yet.
  const basicsInclusiveDays = basicsDates ? inclusiveDayCount(basicsDates.startDate, basicsDates.endDate) : null;
  const expectedNightsFromDates = basicsInclusiveDays != null ? basicsInclusiveDays - 1 : null;
  const nightsMismatch =
    basicsInclusiveDays != null && destinations.length > 0 && expectedNightsFromDates !== nightsTotal;

  // Real road distance/time (lib/routing.ts via lib/use-road-route.ts) —
  // replaces the straight-line lib/kerala-locations.ts estimate for
  // everything this page itself displays. An "unavailable" leg is never
  // folded into these totals and never shown as if it were calculated.
  const { legs: roadLegs, loading: routeLoading } = useRoadRoute(allStops);
  const okLegs = roadLegs.filter((l): l is Extract<typeof roadLegs[number], { status: "ok" }> => l.status === "ok");
  const distanceTotal = Math.round(okLegs.reduce((sum, l) => sum + l.distanceKm, 0) * 10) / 10;
  const driveMinutesTotal = okLegs.reduce((sum, l) => sum + l.durationMin, 0);
  const unavailableLegCount = roadLegs.length - okLegs.length;

  const editingStop = destinations.find((d) => d.id === editingId);

  function openAddModal() {
    setEditingId(null);
    setMapPickedPlace(null);
    setModalOpen(true);
  }

  function openEditModal(id: string) {
    setEditingId(id);
    setModalOpen(true);
  }

  // Reuses the exact same AddDestinationDrawer and submit/backend-sync path
  // as the "+ Add Destination" button — the only difference is how the
  // drawer's initial place gets set (lib/geocoding.ts's reverseGeocode
  // instead of a manual search), per the D.3.4 audit's "smallest safe
  // integration" plan. Pick mode intentionally stays on after a tap
  // (mirroring Map Planner Lab's own toggle persistence) so adding several
  // stops in a row doesn't require re-enabling it each time.
  function handleMapTapToAdd(lat: number, lng: number) {
    setMapPickError(null);
    setMapPickGeocoding(true);
    reverseGeocode(lat, lng)
      .then((place) => {
        setMapPickedPlace(place);
        setEditingId(null);
        setModalOpen(true);
      })
      .catch(() => setMapPickError("Couldn't identify a place there. Try again."))
      .finally(() => setMapPickGeocoding(false));
  }

  // Phase C.2 — tapping the map in "Set starting point" mode. Mirrors
  // handleMapTapToAdd's reverse-geocode pattern above, but updates the
  // starting location instead of opening the destination drawer, and never
  // touches `destinations` (order, nights, overnight all stay exactly as
  // they were). A previous still-in-flight lookup is aborted so it can
  // never resolve after, and overwrite, a newer tap's result.
  function handleMapTapToSetStart(lat: number, lng: number) {
    startPickRequestRef.current?.abort();
    const controller = new AbortController();
    startPickRequestRef.current = controller;
    setStartPickError(null);
    setStartPickWarning(null);
    setStartPickGeocoding(true);
    reverseGeocode(lat, lng, controller.signal)
      .then((place) => {
        if (controller.signal.aborted) return;
        if (
          !Number.isFinite(place.lat) ||
          !Number.isFinite(place.lng) ||
          !isWithinKeralaBounds(place.lat, place.lng)
        ) {
          setStartPickError("Couldn't identify a usable location there. Try another spot.");
          return;
        }
        // Same id-equality duplicate rule already used for shrine chips and
        // manual destination adds (see toggleShrine / handleModalSubmit
        // below) — not a new matching rule introduced for this mode.
        if (destinations.some((d) => d.id === place.id)) {
          setStartPickWarning(
            `${place.name} is already a destination on this route. Remove it there first, or choose a different starting point.`
          );
          return;
        }
        setCustomStart({
          id: resolveCanonicalDestinationId(place),
          name: place.name,
          district: place.district,
          x: 0,
          y: 0,
          lat: place.lat,
          lng: place.lng,
        });
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setStartPickError("Couldn't identify a place there. Try again.");
      })
      .finally(() => {
        // Only the latest request's own completion should clear the loading
        // flag — an aborted, superseded request's finally must not flip it
        // off while a newer lookup is still in flight.
        if (startPickRequestRef.current === controller) setStartPickGeocoding(false);
      });
  }

  /** Returns whether the add/update actually succeeded — callers that don't
   *  care (the manual Add Destination drawer) can ignore the return value,
   *  but Discovery Engine awaits it to show accurate success/error feedback
   *  rather than assuming success just because this didn't throw. */
  async function handleModalSubmit(stop: DestinationStop): Promise<boolean> {
    // Resolve a freshly geocoded/picked id (e.g. "popular-kochi", or a raw
    // Nominatim id for a search result named "Alappuzha") back to this
    // app's canonical catalog id *before* it's persisted anywhere, so the
    // Services step always looks up hotel/restaurant/activity inventory
    // under the same id the catalogs are keyed by. A genuinely custom
    // destination with no catalog match keeps its original id untouched.
    stop = { ...stop, id: resolveCanonicalDestinationId(stop) };
    if (backendTripId) {
      setDrawerSubmitting(true);
      setSyncError(null);
      try {
        if (editingId) {
          const editing = destinations.find((d) => d.id === editingId);
          if (editing?.backendId) {
            await updateDestination(backendTripId, editing.backendId, stop, authedFetch);
          }
          stop = { ...stop, backendId: editing?.backendId };
        } else {
          const created = await createDestination(backendTripId, stop, authedFetch);
          stop = { ...stop, backendId: created.id };
        }
      } catch (err) {
        setDrawerSubmitting(false);
        setSyncError(
          err instanceof ApiError ? err.message : "Could not save this destination. Please try again."
        );
        // Leave the drawer open and local state untouched — never apply a
        // change locally that the backend rejected.
        return false;
      }
      setDrawerSubmitting(false);
    }

    setDestinations((current) => {
      if (editingId) {
        return current.map((d) => (d.id === editingId ? stop : d));
      }
      if (current.some((d) => d.id === stop.id)) return current;
      return [...current, stop];
    });
    setModalOpen(false);
    setEditingId(null);
    setMapPickedPlace(null);
    setSelectedId(stop.id);
    return true;
  }

  async function handleRemove(id: string) {
    const stop = destinations.find((d) => d.id === id);
    if (backendTripId && stop?.backendId) {
      try {
        await deleteDestination(backendTripId, stop.backendId, authedFetch);
      } catch (err) {
        setSyncError(
          err instanceof ApiError ? err.message : "Could not remove this destination. Please try again."
        );
        return; // never remove locally when the backend didn't confirm it
      }
    }
    setSyncError(null);
    setDestinations((current) => current.filter((d) => d.id !== id));
    setSelectedId((current) => (current === id ? null : current));
  }

  // Curated shrine chips add/remove straight from the same `destinations`
  // state a custom stop would — order of selection is preserved, and a
  // shrine already on the route (added via chip or custom search) can be
  // removed again from either place.
  async function toggleShrine(id: string) {
    if (destinations.some((d) => d.id === id)) {
      await handleRemove(id);
      return;
    }
    const shrine = PILGRIMAGE_DESTINATIONS.find((d) => d.id === id);
    if (!shrine || shrine.id === startLocation.id) return;
    const stop: DestinationStop = {
      id: shrine.id,
      name: shrine.name,
      district: shrine.district,
      x: shrine.x,
      y: shrine.y,
      lat: shrine.lat,
      lng: shrine.lng,
      nights: 1,
      overnight: true,
    };
    if (backendTripId) {
      try {
        const created = await createDestination(backendTripId, stop, authedFetch);
        setSyncError(null);
        setDestinations((current) => [...current, { ...stop, backendId: created.id }]);
      } catch (err) {
        setSyncError(
          err instanceof ApiError ? err.message : "Could not add this destination. Please try again."
        );
      }
      return;
    }
    setDestinations((current) => [...current, stop]);
  }

  /** Reordering (drag or the up/down buttons) must stay optimistic — Reorder
   *  .Group's drag gesture needs local state to move immediately, and
   *  blocking on the network would break it. The backend sync is debounced
   *  in the background instead; on failure, the authoritative order is
   *  re-fetched rather than guessed, so a failed save never leaves the UI
   *  silently wrong. */
  function scheduleReorderSync(order: DestinationStop[]) {
    if (!backendTripId) return;
    const tripId = backendTripId;
    if (reorderSyncTimer.current) clearTimeout(reorderSyncTimer.current);
    reorderSyncTimer.current = setTimeout(async () => {
      const backendIds = order.map((d) => d.backendId);
      if (backendIds.some((id) => !id)) return; // an add/remove is still in flight
      try {
        await reorderDestinationsApi(tripId, backendIds as string[], authedFetch);
        setSyncError(null);
      } catch (err) {
        setSyncError(
          err instanceof ApiError ? err.message : "Could not save the new order. Please try again."
        );
        try {
          const rows = await listDestinations(tripId, authedFetch);
          setDestinations(hydrateBackendRows(rows, initialSavedStops));
        } catch {
          // Reconciliation failed too (e.g. offline) — the error banner
          // above already told the organizer the order didn't save.
        }
      }
    }, 600);
  }

  function handleMoveUp(id: string) {
    setDestinations((current) => {
      const index = current.findIndex((d) => d.id === id);
      if (index <= 0) return current;
      const next = current.slice();
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      scheduleReorderSync(next);
      return next;
    });
  }

  function handleMoveDown(id: string) {
    setDestinations((current) => {
      const index = current.findIndex((d) => d.id === id);
      if (index === -1 || index >= current.length - 1) return current;
      const next = current.slice();
      [next[index + 1], next[index]] = [next[index], next[index + 1]];
      scheduleReorderSync(next);
      return next;
    });
  }

  function toggleSelect(id: string) {
    setSelectedId((current) => (current === id ? null : id));
  }

  const backHref = `/trips/create/location${
    templateId ? `?template=${templateId}` : ""
  }`;

  function handleNext() {
    const params = new URLSearchParams();
    if (templateId) params.set("template", templateId);
    router.push(getReviewReturnHref(`/trips/create/services?${params.toString()}`, templateId));
  }

  // The stop immediately preceding the one being edited in the current route
  // order — not just the route's last stop, so the drawer's travel-time
  // preview is correct for any destination, not only the last one. Adding a
  // new destination (editingId null) still appends after the current last
  // stop, same as before.
  const modalPreviousStop = (() => {
    if (!editingId) {
      return destinations.length > 0 ? destinations[destinations.length - 1] : startLocation;
    }
    const editingIndex = destinations.findIndex((d) => d.id === editingId);
    return editingIndex > 0 ? destinations[editingIndex - 1] : startLocation;
  })();

  const container: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: shouldReduce ? 0 : 0.1 } },
  };
  const item: Variants = shouldReduce
    ? { hidden: { opacity: 1, y: 0 }, show: { opacity: 1, y: 0 } }
    : {
        hidden: { opacity: 0, y: 14 },
        show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
      };

  return (
    <div className="-mx-10 -my-10 flex flex-col bg-[#FAF8F4] px-10 py-4 xl:-mx-14 xl:-my-12 xl:px-14 xl:py-6 lg:h-[calc(100vh-2px)] lg:overflow-hidden">
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-3 lg:min-h-0 lg:flex-1"
      >
        <motion.div variants={item} className="shrink-0">
          <CreateStepper activeIndex={1} tripId={tripId} />
        </motion.div>

        <motion.div variants={item} className="shrink-0 flex flex-col gap-1">
          <Link
            href={backHref}
            className="inline-flex w-fit items-center gap-1.5 font-body text-sm text-text-grey transition-colors hover:text-navy"
          >
            <ArrowLeft size={14} /> Back
          </Link>
          <h1 className="font-heading text-2xl font-bold text-navy">
            Destinations &amp; Route
          </h1>
          <p className="font-body text-base text-text-grey">
            Build the route your group will travel, stop by stop.
          </p>
        </motion.div>

        <AnimatePresence>
          {bannerVisible && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="shrink-0 overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 rounded-xl bg-mint/20 px-4 py-3">
                <p className="font-body text-base text-navy">
                  Pre-filled from{" "}
                  <span className="font-semibold">
                    {templateName ?? "your selected template"}
                  </span>{" "}
                  &mdash; adjust anything before continuing.
                </p>
                <button
                  type="button"
                  onClick={() => setBannerVisible(false)}
                  aria-label="Dismiss"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-navy/60 transition-colors hover:bg-navy/10 hover:text-navy"
                >
                  <X size={14} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          variants={item}
          className="grid grid-cols-1 gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[65fr_35fr] lg:grid-rows-[minmax(0,1fr)]"
        >
          <div className="relative aspect-[2/3] w-full min-h-0 overflow-hidden rounded-3xl lg:aspect-auto lg:h-full">
            <RouteMap
              stops={allStops}
              selectedId={selectedId}
              onSelectStop={toggleSelect}
              showFitControl={destinations.length > 0}
              legs={roadLegs}
              onMapClick={
                mapPickModeOn
                  ? handleMapTapToAdd
                  : startPickModeOn
                    ? handleMapTapToSetStart
                    : undefined
              }
            />

            <button
              type="button"
              onClick={() => {
                setMapPickModeOn((current) => {
                  const next = !current;
                  // Phase C.2 — the two map-pick modes are mutually
                  // exclusive; turning this one on always turns the other
                  // off (and clears its own transient status).
                  if (next) {
                    setStartPickModeOn(false);
                    setStartPickError(null);
                    setStartPickWarning(null);
                  }
                  return next;
                });
                setMapPickError(null);
              }}
              aria-pressed={mapPickModeOn}
              className={cn(
                "absolute left-4 top-4 z-[800] flex items-center gap-1.5 rounded-full px-3 py-2 font-body text-xs font-semibold shadow-md transition-colors",
                mapPickModeOn ? "bg-orange text-white" : "bg-white text-navy hover:bg-navy/5"
              )}
            >
              <Navigation size={13} />
              {mapPickModeOn ? "Tap map to add a destination" : "Tap map to add"}
            </button>

            <button
              type="button"
              onClick={() => {
                setStartPickModeOn((current) => {
                  const next = !current;
                  if (next) {
                    setMapPickModeOn(false);
                    setMapPickError(null);
                  }
                  return next;
                });
                setStartPickError(null);
                setStartPickWarning(null);
              }}
              aria-pressed={startPickModeOn}
              className={cn(
                "absolute left-4 top-16 z-[800] flex items-center gap-1.5 rounded-full px-3 py-2 font-body text-xs font-semibold shadow-md transition-colors",
                startPickModeOn ? "bg-navy text-white" : "bg-white text-navy hover:bg-navy/5"
              )}
            >
              <Flag size={13} />
              {startPickModeOn ? "Tap map to set start" : "Set starting point"}
            </button>

            {mapPickModeOn && (mapPickGeocoding || mapPickError) && (
              <div
                className={cn(
                  "absolute inset-x-0 bottom-4 z-[800] mx-auto w-fit max-w-[90%] rounded-full px-3 py-1.5 text-center font-body text-xs shadow-md",
                  mapPickError ? "bg-orange text-white" : "bg-white text-navy"
                )}
              >
                {mapPickError ?? "Finding this place..."}
              </div>
            )}

            {startPickModeOn && (startPickGeocoding || startPickError || startPickWarning) && (
              <div
                className={cn(
                  "absolute inset-x-0 bottom-4 z-[800] mx-auto w-fit max-w-[90%] rounded-full px-3 py-1.5 text-center font-body text-xs shadow-md",
                  startPickError ? "bg-orange text-white" : "bg-white text-navy"
                )}
              >
                {startPickError ?? startPickWarning ?? "Finding this place..."}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4 lg:h-full lg:min-h-0">
            <div className="shrink-0">
              <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
                Route Summary
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-body text-sm text-navy">
                <span className="flex items-center gap-1.5">
                  <MapPinned size={13} className="text-orange" />
                  <MetricValue value={String(destinations.length)} /> Stops
                </span>
                <span className="text-navy/20" aria-hidden="true">·</span>
                <span className="flex items-center gap-1.5">
                  <CalendarDays size={13} className="text-navy/60" />
                  <MetricValue value={String(nightsTotal)} /> Nights
                </span>
                <span className="text-navy/20" aria-hidden="true">·</span>
                <span className="flex items-center gap-1.5">
                  <Route size={13} className="text-navy/60" />
                  <MetricValue
                    value={routeLoading ? "Calculating..." : roadLegs.length > 0 ? `~${distanceTotal} km` : "—"}
                  />
                </span>
                <span className="text-navy/20" aria-hidden="true">·</span>
                <span className="flex items-center gap-1.5">
                  <Navigation size={13} className="text-navy/60" />
                  <MetricValue
                    value={
                      routeLoading
                        ? "Calculating..."
                        : driveMinutesTotal > 0
                          ? `~${formatDuration(driveMinutesTotal / 60)}`
                          : "—"
                    }
                  />
                  drive
                </span>
              </div>
              <p className="mt-1 font-body text-[11px] text-text-grey">
                Estimated via OpenStreetMap road routing &mdash; not a live traffic prediction.
              </p>
              {unavailableLegCount > 0 && !routeLoading && (
                <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-orange/30 bg-orange/5 px-3 py-2">
                  <AlertTriangle size={13} className="mt-0.5 shrink-0 text-orange" />
                  <p className="font-body text-xs text-navy/80">
                    Road route unavailable for {unavailableLegCount} leg{unavailableLegCount === 1 ? "" : "s"} &mdash; excluded from the
                    totals above, never estimated.
                  </p>
                </div>
              )}
              {nightsMismatch && basicsInclusiveDays != null && expectedNightsFromDates != null && (
                <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-orange/30 bg-orange/5 px-3 py-2">
                  <AlertTriangle size={13} className="mt-0.5 shrink-0 text-orange" />
                  <p className="font-body text-xs text-navy/80">
                    Your trip dates span {basicsInclusiveDays} day{basicsInclusiveDays === 1 ? "" : "s"} ({expectedNightsFromDates}{" "}
                    night{expectedNightsFromDates === 1 ? "" : "s"}), but your selected destinations currently add up to{" "}
                    {nightsTotal} night{nightsTotal === 1 ? "" : "s"}. The itinerary and hotel stays below will keep being based on
                    the {nightsTotal} destination night{nightsTotal === 1 ? "" : "s"}, not the dates above.
                  </p>
                </div>
              )}
            </div>

            {mode === "pilgrimage" && (
              <div className="shrink-0">
                <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
                  Sacred Destinations
                </p>
                <div className="mt-2 flex gap-3 overflow-x-auto pb-1">
                  {PILGRIMAGE_DESTINATIONS.map((shrine) => {
                    const active = destinations.some((d) => d.id === shrine.id);
                    return (
                      <button
                        key={shrine.id}
                        type="button"
                        onClick={() => toggleShrine(shrine.id)}
                        aria-pressed={active}
                        className="group relative w-28 shrink-0 overflow-hidden rounded-xl text-left"
                      >
                        <div className="relative h-20 w-full overflow-hidden">
                          <Image
                            src={shrine.imageUrl}
                            alt={shrine.name}
                            fill
                            sizes="112px"
                            className={cn(
                              "object-cover transition-all duration-300",
                              !active && "opacity-90 group-hover:opacity-100"
                            )}
                          />
                          <div
                            className={cn(
                              "absolute inset-0 transition-colors",
                              active ? "bg-navy/20 ring-2 ring-inset ring-orange" : "bg-navy/10"
                            )}
                          />
                          {active && (
                            <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-orange text-white">
                              <Check size={11} strokeWidth={3} />
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 line-clamp-2 font-body text-xs font-medium leading-snug text-navy">
                          {shrine.name}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tripTheme && (
              <button
                type="button"
                onClick={() => setThemeOpen(true)}
                className="flex shrink-0 items-center justify-between gap-2 rounded-xl bg-orange/10 px-4 py-2.5 text-left transition-colors hover:bg-orange/15"
              >
                <span className="font-body text-sm text-navy">
                  <span aria-hidden>{tripTheme.emoji}</span> Theme: <span className="font-semibold">{tripTheme.label}</span>
                </span>
                <span className="font-body text-xs font-semibold text-orange">See places</span>
              </button>
            )}

            <p className="shrink-0 font-heading text-base font-semibold text-navy">
              Itinerary Stops
            </p>

            <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
              <StartStopCard
                name={startLocation.name}
                district={startLocation.district}
                selected={selectedId === startLocation.id}
                onSelect={() => toggleSelect(startLocation.id)}
              />

              {destinations.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="flex flex-col gap-2 rounded-xl bg-navy/[0.02] px-4 py-4"
                >
                  <p className="font-body text-sm text-text-grey">
                    No destinations yet. Choose places yourself, or pick a
                    theme and we&rsquo;ll suggest the places that fit.
                  </p>
                  <button
                    type="button"
                    onClick={() => setThemeOpen(true)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-orange px-4 py-3 font-body text-base font-semibold text-white transition-colors hover:bg-orange/90"
                  >
                    <Sparkles size={16} /> Plan by theme
                  </button>
                  <button
                    type="button"
                    onClick={openAddModal}
                    className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-navy/20 px-4 py-3 font-body text-base font-medium text-navy transition-colors hover:border-orange hover:bg-orange/5 hover:text-orange"
                  >
                    <Compass size={16} /> + Add Destination
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscoveryOpen(true)}
                    className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-mint px-4 py-3 font-body text-base font-medium text-navy transition-colors hover:border-orange hover:bg-orange/5 hover:text-orange"
                  >
                    <Compass size={16} /> Help me discover places
                  </button>
                </motion.div>
              ) : (
                <>
                  <Reorder.Group
                    axis="y"
                    values={destinations}
                    onReorder={(next) => {
                      setDestinations(next);
                      scheduleReorderSync(next);
                    }}
                    className="flex flex-col gap-2.5"
                  >
                    <AnimatePresence initial={false}>
                      {destinations.map((stop, index) => {
                        const prev = index === 0 ? startLocation : destinations[index - 1];
                        // allStops = [startLocation, ...destinations], so the leg
                        // into this stop is always roadLegs[index] — same position.
                        const leg = roadLegs[index];
                        const travelLabel = routeLoading
                          ? `from ${prev.name} · calculating road route...`
                          : leg?.status === "ok"
                            ? `from ${prev.name} · ${leg.distanceKm} km · ~${formatDuration(leg.durationMin / 60)}`
                            : leg?.status === "unavailable"
                              ? `Road route unavailable from ${prev.name}`
                              : undefined;
                        return (
                          <DestinationStopCard
                            key={stop.id}
                            index={index + 2}
                            stop={stop}
                            travelLabel={travelLabel}
                            selected={selectedId === stop.id}
                            canMoveUp={index > 0}
                            canMoveDown={index < destinations.length - 1}
                            onSelect={() => toggleSelect(stop.id)}
                            onEdit={() => openEditModal(stop.id)}
                            onRemove={() => handleRemove(stop.id)}
                            onMoveUp={() => handleMoveUp(stop.id)}
                            onMoveDown={() => handleMoveDown(stop.id)}
                          />
                        );
                      })}
                    </AnimatePresence>
                  </Reorder.Group>

                  <button
                    type="button"
                    onClick={openAddModal}
                    className="shrink-0 rounded-xl border border-dashed border-navy/20 px-4 py-3 text-center font-body text-base font-medium text-navy transition-colors hover:border-orange hover:bg-orange/5 hover:text-orange"
                  >
                    + Add Another Destination
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscoveryOpen(true)}
                    className="shrink-0 flex items-center justify-center gap-2 rounded-xl border border-dashed border-mint px-4 py-3 text-center font-body text-base font-medium text-navy transition-colors hover:border-orange hover:bg-orange/5 hover:text-orange"
                  >
                    <Compass size={16} /> Discover more places
                  </button>
                  <button
                    type="button"
                    onClick={() => setThemeOpen(true)}
                    className="shrink-0 flex items-center justify-center gap-2 rounded-xl border border-dashed border-orange/40 px-4 py-3 text-center font-body text-base font-medium text-navy transition-colors hover:border-orange hover:bg-orange/5 hover:text-orange"
                  >
                    <Sparkles size={16} /> {tripTheme ? `More ${tripTheme.label} places` : "Plan by theme"}
                  </button>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>

      <AddDestinationDrawer
        open={modalOpen}
        previousStop={modalPreviousStop}
        contextStops={allStops}
        editingStop={editingStop}
        initialPlace={mapPickedPlace}
        oneDayTrip={basicsInclusiveDays === 1}
        onClose={() => {
          setModalOpen(false);
          setEditingId(null);
          setMapPickedPlace(null);
        }}
        onSubmit={handleModalSubmit}
        submitting={drawerSubmitting}
        submitError={syncError}
      />

      {themeOpen && (
        <ThemePlanner
          tripDestinations={destinations.map((d) => ({ id: d.id, name: d.name }))}
          routeEnd={(() => {
            const end = destinations[destinations.length - 1] ?? startLocation;
            return Number.isFinite(end.lat) && Number.isFinite(end.lng) ? { lat: end.lat, lng: end.lng } : null;
          })()}
          onAddPlace={(stop) => handleModalSubmit(asDayVisitOnOneDayTrip(stop))}
          onClose={() => setThemeOpen(false)}
        />
      )}

      {discoveryOpen && (
        <DiscoveryEngine
          tripDestinations={destinations.map((d) => ({ id: d.id, name: d.name, lat: d.lat, lng: d.lng }))}
          startLocation={{ id: startLocation.id, name: startLocation.name, lat: startLocation.lat, lng: startLocation.lng }}
          onAddPlace={(stop) => handleModalSubmit(asDayVisitOnOneDayTrip(stop))}
          onClose={() => setDiscoveryOpen(false)}
        />
      )}

      <div className="-mx-10 mt-3 flex shrink-0 flex-col gap-2 border-t border-navy/10 bg-white px-10 py-3 shadow-[0_-2px_8px_-4px_rgba(45,62,80,0.1)] xl:-mx-14 xl:px-14">
        {syncError && !modalOpen && <FormError message={syncError} />}
        <div className="flex items-center justify-between">
          <Link href={backHref} className={buttonVariants({ variant: "outline", size: "md" })}>
            Back
          </Link>
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleNext}
            className={buttonVariants({ variant: "accent", size: "md" })}
          >
            Next: Services &rarr;
          </motion.button>
        </div>
      </div>
    </div>
  );
}
