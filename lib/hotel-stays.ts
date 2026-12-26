import {
  DestinationStay,
  DestinationStopSummary,
  RoomSelectionItem,
  ServicesDraft,
} from "./listing-draft";
import { computeTripSchedule, TripScheduleInput, TripScheduleStopInput } from "./trip-schedule";
import { buildCatalogFallbackLeg, buildRoadLegsForItinerary, scheduleAroundPlans } from "./itinerary";
import type { RouteLeg } from "./routing";

// Parses in explicit LOCAL midnight (never UTC) and formats back from local
// date fields, so calendar-day arithmetic never round-trips through UTC —
// the previous new Date(iso)/toISOString() round-trip could stop advancing
// the date entirely when `iso` landed on a DST spring-forward day in a
// negative-UTC-offset timezone (e.g. America/Los_Angeles, America/New_York).
// Anything that isn't a genuine YYYY-MM-DD calendar date, or a non-integer
// `days`, is returned unchanged rather than thrown or replaced.
function addDays(iso: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match || !Number.isInteger(days)) return iso;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime()) || d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return iso;
  }
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

/** Whole calendar nights between two YYYY-MM-DD dates, parsed at local
 *  midnight (matching `addDays` above and the engine's own `dayIndex`
 *  convention) so this never drifts a day from DST or timezone offsets.
 *  Returns null for a malformed or non-positive range rather than NaN. */
export function nightsBetween(checkIn: string, checkOut: string): number | null {
  const inDate = new Date(`${checkIn}T00:00:00`);
  const outDate = new Date(`${checkOut}T00:00:00`);
  if (Number.isNaN(inDate.getTime()) || Number.isNaN(outDate.getTime())) return null;
  const nights = Math.round((outDate.getTime() - inDate.getTime()) / 86400000);
  return nights > 0 ? nights : null;
}

/** Turns the real overnight stops into dated stay records, sequential from
 *  the trip's start date — no destination invents its own dates. */
export function computeStayDates(
  stops: DestinationStopSummary[],
  tripStartDate: string
): { destinationId: string; destinationName: string; nights: number; checkIn: string; checkOut: string }[] {
  let cursor = tripStartDate;
  return stops.map((stop) => {
    const checkIn = cursor;
    const checkOut = addDays(cursor, stop.nights);
    cursor = checkOut;
    return {
      destinationId: stop.id,
      destinationName: stop.name,
      nights: stop.nights,
      checkIn,
      checkOut,
    };
  });
}

/** A hotel stay's dates as placed by the central scheduling engine (or, when
 *  the engine can't place a stop at all, the naive fallback cursor below) —
 *  Phase 2d. Same shape `computeStayDates` already returns, plus two fields
 *  that distinguish a real engine-computed date from one that leans on an
 *  estimate: `estimated` (this date did not come from a real, measured road
 *  leg — either a straight-line catalog guess or, worse, the fully naive
 *  per-stop cursor) and `warnings` (the engine's own per-stop warnings for
 *  this destination, e.g. "exceeds trip dates" — surfaced, never dropped). */
export interface HotelStaySchedule {
  destinationId: string;
  destinationName: string;
  nights: number;
  checkIn: string;
  checkOut: string;
  estimated: boolean;
  warnings: string[];
  /** "HH:MM" on the `checkIn` day; absent when it isn't known. */
  arrivalTime?: string;
}

export interface HotelScheduleResult {
  /** "unavailable": the trip has no start date yet, so nothing honest can
   *  be computed — every entry in `stays` is a last-resort placeholder.
   *  "partial": the engine ran, but at least one destination's dates rely
   *  on an estimate (see each stay's own `estimated` flag for which).
   *  "ok": every destination got a real engine date from a real road leg. */
  status: "ok" | "partial" | "unavailable";
  stays: HotelStaySchedule[];
  /** Trip-level engine warnings (e.g. a defaulted start time), excluding
   *  anything about the return journey — Hotel never fetches a return leg,
   *  so that warning would always fire here and would be noise. */
  warnings: string[];
}

export interface HotelScheduleInput {
  /** Full destination list, day-visits included — travel time through a
   *  day-visit still counts toward when an overnight stop is reached, even
   *  though only overnight stops end up in the returned `stays`. */
  allStops: DestinationStopSummary[];
  tripStartDate: string;
  tripEndDate: string;
  startTime?: string;
  returnDeadline?: string;
  startLocationId: string;
  startLocationName: string;
  startLocationLat?: number;
  startLocationLng?: number;
  /** Meals and activities already planned — they lengthen a day visit, so
   *  they move the arrival at the stops after it. */
  services?: Pick<ServicesDraft, "restaurant" | "activities">;
  signal?: AbortSignal;
}

/** Engine-backed replacement for the naive `computeStayDates` cursor —
 *  Phase 2d. Fetches the same real road-route data the Itinerary screen
 *  itself uses (`buildRoadLegsForItinerary`), falls back leg-by-leg to the
 *  same straight-line catalog estimate Itinerary falls back to
 *  (`buildCatalogFallbackLeg`) when a real leg isn't available, then runs
 *  the actual central scheduling engine (`computeTripSchedule`) over the
 *  full stop list so a destination's check-in date reflects every day-visit
 *  and travel leg that precedes it — not just a sequential night count.
 *
 *  Deliberately never fetches or passes a return leg: hotel dates don't
 *  depend on the return journey, and `computeTripSchedule` would otherwise
 *  mark the whole trip "infeasible" purely because of a leg Hotel has no
 *  use for. For the same reason this function never reads
 *  `TripSchedule.feasible`/`status` (those are trip-wide and entangled with
 *  the return leg) — only each stop's own `status`/`date`/`departureDate`.
 *
 *  A stop the engine could not place at all (`status === "unscheduled_missing_route"`,
 *  i.e. no route data anywhere in the chain up to it) falls back to
 *  `computeStayDates`'s naive per-stop cursor for that one destination,
 *  clearly marked `estimated: true` with an explanatory warning — never
 *  presented as a confirmed date. */
export async function computeHotelStayDates(input: HotelScheduleInput): Promise<HotelScheduleResult> {
  const {
    allStops,
    tripStartDate,
    tripEndDate,
    startTime,
    returnDeadline,
    startLocationId,
    startLocationName,
    startLocationLat,
    startLocationLng,
    services,
    signal,
  } = input;

  const overnightStops = allStops.filter((s) => s.nights > 0);
  // A route with only day visits has no stays, but Meals and Activities still
  // need the date of each visit: those come back with 0 nights, checking in
  // and out on the same day.
  const datedStops = overnightStops.length > 0 ? overnightStops : allStops;
  if (datedStops.length === 0) return { status: "ok", stays: [], warnings: [] };

  if (!tripStartDate) {
    return {
      status: "unavailable",
      stays: computeStayDates(datedStops, new Date().toISOString().slice(0, 10)).map((s) => ({
        ...s,
        estimated: true,
        warnings: ["Trip start date isn't set yet — this date is a placeholder, not a schedule."],
      })),
      warnings: ["Trip start date isn't set yet."],
    };
  }

  const roadLegs = await buildRoadLegsForItinerary(startLocationLat, startLocationLng, allStops, signal);

  const estimateFlags: boolean[] = [];
  const effectiveRoadLegs: (RouteLeg | undefined)[] = allStops.map((stop, i) => {
    const real = roadLegs?.[i];
    if (real) {
      estimateFlags[i] = false;
      return real;
    }
    const fromId = i === 0 ? startLocationId : allStops[i - 1].id;
    estimateFlags[i] = true;
    return buildCatalogFallbackLeg(fromId, stop.id);
  });

  const scheduleStops: TripScheduleStopInput[] = allStops.map((s) => ({
    id: s.id,
    name: s.name,
    lat: s.lat,
    lng: s.lng,
    visitMinutes: s.visitMinutes,
    visitMinutesIsEstimate: s.visitMinutesIsEstimate,
    overnight: s.overnight ?? s.nights > 0,
    nights: s.nights,
  }));

  const scheduleInput: TripScheduleInput = {
    startLocation: { id: startLocationId, name: startLocationName || "the starting point" },
    tripStartDate,
    tripEndDate,
    startTime,
    returnDeadline,
    stops: scheduleStops,
    roadLegs: effectiveRoadLegs,
    // returnLeg intentionally omitted — see doc comment above.
  };
  const schedule = services ? scheduleAroundPlans(scheduleInput, services) : computeTripSchedule(scheduleInput);

  const scheduledById = new Map(schedule.stops.map((s) => [s.id, s]));
  const naiveById = new Map(computeStayDates(datedStops, tripStartDate).map((s) => [s.destinationId, s]));

  let anyEstimated = false;
  const stays: HotelStaySchedule[] = datedStops.map((stop) => {
    const scheduled = scheduledById.get(stop.id);
    const indexInAllStops = allStops.findIndex((s) => s.id === stop.id);
    const legIsEstimate = indexInAllStops < 0 || estimateFlags[indexInAllStops];

    if (scheduled && scheduled.date && scheduled.departureDate) {
      if (legIsEstimate) anyEstimated = true;
      return {
        destinationId: stop.id,
        destinationName: stop.name,
        nights: stop.nights,
        checkIn: scheduled.date,
        checkOut: scheduled.departureDate,
        estimated: legIsEstimate,
        warnings: scheduled.warnings,
        arrivalTime: scheduled.arrivalTime ?? undefined,
      };
    }

    anyEstimated = true;
    const naive = naiveById.get(stop.id);
    return {
      destinationId: stop.id,
      destinationName: stop.name,
      nights: stop.nights,
      checkIn: naive?.checkIn ?? tripStartDate,
      checkOut: naive?.checkOut ?? tripStartDate,
      estimated: true,
      warnings: ["Road travel time to this destination is unavailable, so this date is a rough estimate, not a confirmed schedule."],
    };
  });

  return {
    status: anyEstimated ? "partial" : "ok",
    stays,
    warnings: schedule.warnings.filter((w) => !/return/i.test(w)),
  };
}

/** Detects when a CONFIRMED booked stay's dates no longer match what the
 *  engine-backed schedule would place for that destination today — e.g. an
 *  earlier destination's visit duration or travel time changed after this
 *  stay was booked. Purely derived, mirroring `stayNeedsAttention`'s own
 *  pattern exactly: never written back onto the stay, never resolves
 *  itself automatically, and never introduces a new `StayStatus` value —
 *  the stay stays "booked" with its original dates untouched; the caller
 *  surfaces this alongside the booking so the organizer can decide what to
 *  do. Returns null when there's nothing to flag (not booked, no computed
 *  schedule for this destination, or the dates already agree). */
export function stayScheduleConflict(
  stay: DestinationStay,
  scheduled: HotelStaySchedule[]
): { scheduledCheckIn: string; scheduledCheckOut: string; estimated: boolean } | null {
  if (stay.status !== "booked") return null;
  const match = scheduled.find((s) => s.destinationId === stay.destinationId);
  if (!match) return null;
  if (match.checkIn === stay.checkIn && match.checkOut === stay.checkOut) return null;
  return { scheduledCheckIn: match.checkIn, scheduledCheckOut: match.checkOut, estimated: match.estimated };
}

/** Everything a hotel screen needs to display about one destination's stay
 *  relative to the current engine schedule — a single derived lookup so
 *  every screen in the booking flow (Detail/Results/Rooms/Confirm, not just
 *  Overview) shows the same "Estimated"/conflict information without each
 *  re-deriving it its own way. Purely a read: never written anywhere, and
 *  safe to call every render — `scheduled` is already computed once per
 *  mount by `useHotelSchedule()`. Returns null only when this destination
 *  has no entry in `scheduled` at all (e.g. it fell out of the route). */
export interface StayScheduleMeta {
  /** True when the CURRENTLY STORED checkIn/checkOut for this stay came
   *  from an estimate, not a real measured route — i.e. this is the same
   *  `estimated` flag a fresh schedule carries for this destination,
   *  surfaced for display next to whatever dates are actually on screen. */
  estimated: boolean;
  warnings: string[];
  /** What the engine would schedule for this destination right now — may
   *  differ from the stay's own checkIn/checkOut (see `conflict`). */
  scheduledCheckIn: string;
  scheduledCheckOut: string;
  /** Non-null only for an already-booked stay whose confirmed dates no
   *  longer match the fresh schedule — see `stayScheduleConflict`. Never
   *  implies the stay's own dates should change; display only. */
  conflict: { scheduledCheckIn: string; scheduledCheckOut: string; estimated: boolean } | null;
}

export function describeStaySchedule(stay: DestinationStay, scheduled: HotelStaySchedule[]): StayScheduleMeta | null {
  const match = scheduled.find((s) => s.destinationId === stay.destinationId);
  if (!match) return null;
  return {
    estimated: match.estimated,
    warnings: match.warnings,
    scheduledCheckIn: match.checkIn,
    scheduledCheckOut: match.checkOut,
    conflict: stayScheduleConflict(stay, scheduled),
  };
}

/** The result of checking whether it's safe to submit a NEW hotel booking
 *  (Phase 2d follow-up — `hotel-confirm.tsx`'s critical requirement: never
 *  silently book stale dates). Pure and derived fresh on every render —
 *  nothing here is persisted until the caller's own save path runs. */
export interface BookingRevalidation {
  /** True once `hotel-confirm.tsx`'s submit action may actually run. */
  canSubmit: boolean;
  /** True when the engine's current dates for this destination differ from
   *  the stay's own stored dates and the organizer hasn't explicitly
   *  accepted them yet — the caller must show a review state and refuse to
   *  submit, never silently carry the stale dates through. */
  needsReview: boolean;
  /** True when no usable schedule exists for this destination right now
   *  (the fetch failed, or this destination isn't in the computed result)
   *  — the caller must block submission and explain why, never assume the
   *  stored dates are still accurate. */
  scheduleUnavailable: boolean;
  /** The dates a submit action should actually write: the stay's own
   *  dates, unless the organizer has explicitly accepted the engine's
   *  updated ones (`datesAccepted`). */
  effectiveCheckIn: string;
  effectiveCheckOut: string;
  /** Nights implied by `effectiveCheckIn`/`effectiveCheckOut` — kept in
   *  sync so an accepted date change (e.g. one extra night) is reflected
   *  in pricing instead of silently billing the stay's old night count. */
  effectiveNights: number;
}

export function evaluateBookingRevalidation(
  stay: Pick<DestinationStay, "destinationId" | "checkIn" | "checkOut" | "nights">,
  scheduleLoading: boolean,
  scheduled: HotelStaySchedule[] | null,
  datesAccepted: boolean
): BookingRevalidation {
  const scheduledEntry = scheduled?.find((s) => s.destinationId === stay.destinationId);
  const datesChanged = !!scheduledEntry && (scheduledEntry.checkIn !== stay.checkIn || scheduledEntry.checkOut !== stay.checkOut);
  const scheduleUnavailable = !scheduleLoading && (!scheduled || !scheduledEntry);
  const needsReview = datesChanged && !datesAccepted;
  const canSubmit = !scheduleLoading && !scheduleUnavailable && !needsReview;
  const useUpdatedDates = datesChanged && datesAccepted && !!scheduledEntry;
  const effectiveCheckIn = useUpdatedDates ? scheduledEntry!.checkIn : stay.checkIn;
  const effectiveCheckOut = useUpdatedDates ? scheduledEntry!.checkOut : stay.checkOut;
  return {
    canSubmit,
    needsReview,
    scheduleUnavailable,
    effectiveCheckIn,
    effectiveCheckOut,
    effectiveNights: (useUpdatedDates ? nightsBetween(effectiveCheckIn, effectiveCheckOut) : null) ?? stay.nights,
  };
}

/** Merges the engine-backed hotel schedule (`computeHotelStayDates`) with
 *  whatever decisions already exist in the draft. A destination keeps its
 *  booked/skipped status and selection across reroutes; a destination no
 *  longer on the route is dropped; a newly added one starts "pending".
 *
 *  A PENDING/SKIPPED/NOT_REQUIRED stay's dates are always refreshed from
 *  `scheduled`, since reordering stops or travel-time changes shift them —
 *  unchanged behavior from before the engine integration. A BOOKED stay's
 *  checkIn/checkOut are never overwritten here: once confirmed, those are
 *  the organizer's actual booking and must never move or vanish silently.
 *  If the freshly computed schedule disagrees with a booked stay's dates,
 *  that's surfaced separately via `stayScheduleConflict` — this function
 *  itself never resolves or reports the conflict, only protects the dates. */
export function reconcileStays(
  existingStays: DestinationStay[],
  scheduled: HotelStaySchedule[]
): DestinationStay[] {
  return scheduled.map((stop) => {
    const existing = existingStays.find((s) => s.destinationId === stop.destinationId);
    if (existing) {
      if (existing.status === "booked") {
        // checkIn/checkOut/nights/hotel/rooms/total are the confirmed
        // booking's own record — never replaced by a fresh schedule here.
        // stayScheduleConflict()/describeStaySchedule() still compare this
        // stay against `scheduled` independently, so a mismatch stays
        // visible without this function ever rewriting the booking itself.
        return { ...existing, destinationName: stop.destinationName };
      }
      return {
        ...existing,
        destinationName: stop.destinationName,
        nights: stop.nights,
        checkIn: stop.checkIn,
        checkOut: stop.checkOut,
      };
    }
    return {
      destinationId: stop.destinationId,
      destinationName: stop.destinationName,
      nights: stop.nights,
      checkIn: stop.checkIn,
      checkOut: stop.checkOut,
      status: "pending",
      hotel: null,
      rooms: [],
      total: 0,
    };
  });
}

export function roomsRequired(guestCount: number, capacityPerRoom: number) {
  if (capacityPerRoom <= 0) return 0;
  return Math.ceil(guestCount / capacityPerRoom);
}

export function totalGuestsCovered(rooms: RoomSelectionItem[]) {
  return rooms.reduce((sum, r) => sum + r.capacity * r.quantity, 0);
}

export function totalRoomsCount(rooms: RoomSelectionItem[]) {
  return rooms.reduce((sum, r) => sum + r.quantity, 0);
}

export function stayTotal(rooms: RoomSelectionItem[], nights: number) {
  const perNight = rooms.reduce((sum, r) => sum + r.pricePerNight * r.quantity, 0);
  return perNight * Math.max(nights, 1);
}

export interface StayPricingBreakdown {
  roomCharges: number;
  taxesAndFees: number;
  total: number;
}

/** Decomposes the real room total (rate × rooms × nights — never invented)
 *  into a transparent breakdown, mirroring the vehicle flow's approach of
 *  never showing a number that wasn't already derived from the catalog. */
export function buildStayPricing(rooms: RoomSelectionItem[], nights: number): StayPricingBreakdown {
  const total = stayTotal(rooms, nights);
  const taxesAndFees = Math.round(total * 0.05);
  const roomCharges = total - taxesAndFees;
  return { roomCharges, taxesAndFees, total };
}

export function hotelServiceCost(stays: DestinationStay[]) {
  return stays.reduce((sum, s) => sum + (s.status === "booked" ? s.total : 0), 0);
}

export function staySummaryCounts(stays: DestinationStay[]) {
  return {
    booked: stays.filter((s) => s.status === "booked").length,
    skipped: stays.filter((s) => s.status === "skipped").length,
    pending: stays.filter((s) => s.status === "pending").length,
    notRequired: stays.filter((s) => s.status === "not_required").length,
  };
}

export function allStaysDecided(stays: DestinationStay[]) {
  return stays.every((s) => s.status !== "pending");
}

/** A booked stay whose room allocation no longer covers the trip's current
 *  group size — e.g. rooms were chosen for 28 guests and the group later
 *  grew to 120. Derived live from `rooms`/`passengerCount` on every render,
 *  never written back onto `status`: the stay stays "booked" (so it's never
 *  silently discarded and the hotel cost keeps flowing into the trip total
 *  as-is), this just flags that it needs a revisit. Resolves itself the
 *  moment enough rooms are added — no separate "needs attention" status to
 *  reconcile back out. */
export function stayNeedsAttention(stay: DestinationStay, passengerCount: number): boolean {
  return stay.status === "booked" && totalGuestsCovered(stay.rooms) < passengerCount;
}

export function firstPendingStay(stays: DestinationStay[]) {
  return stays.find((s) => s.status === "pending") ?? null;
}

export function nightsLabel(nights: number) {
  return nights === 1 ? "1 night" : `${nights} nights`;
}

export function formatStayDate(iso: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}
