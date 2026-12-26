/**
 * Phase 2a — the foundation of a central, time-aware trip scheduling
 * engine. This module is a PURE function: it is not called from any
 * screen, does not read sessionStorage, does not fetch routes itself, and
 * does not change how the Itinerary/Hotel/Restaurant/Activity screens work
 * today. A later, separately-approved phase wires a consumer to this.
 *
 * It deliberately mirrors conventions already established in lib/itinerary.ts
 * (the "HH:MM" time-string helpers, the DST-safe addDaysIso, the
 * roadLegs[i]-is-the-leg-ending-at-stops[i] indexing used by
 * buildRoadLegsForItinerary) so a future caller can reuse the same data
 * without reshaping it.
 */

import { RouteLeg } from "./routing";

// ---------------------------------------------------------------------
// Time helpers — identical approach to lib/itinerary.ts's private ones
// (duplicated rather than imported, since neither module depends on the
// other and this one must stay standalone/pure for this phase).
// ---------------------------------------------------------------------

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function fromMinutes(totalMinutesOfDay: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutesOfDay)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Parses/advances in explicit LOCAL midnight, never UTC — see the
 *  identical function and its comment in lib/itinerary.ts for why
 *  (DST-safe calendar-day arithmetic). Duplicated here for the same
 *  standalone-module reason as the time helpers above. */
function addDaysIso(iso: string, days: number): string {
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

/** YYYY-MM-DD string comparison — safe because the format is fixed-width
 *  and zero-padded, so lexicographic order is calendar order. */
function dateAtOrBefore(a: string, b: string): boolean {
  return a <= b;
}

// ---------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------

export interface TripScheduleLocation {
  id?: string;
  name: string;
  lat?: number;
  lng?: number;
}

/** What the engine needs about a single destination — a strict subset of
 *  DestinationStop's fields, so a caller can pass trip.stops directly
 *  without reshaping. `nights`/`overnight` are carried through to the
 *  output for display only; per Phase 2 rule 4, neither one drives any
 *  date/time math here — only travel time and visitMinutes do. */
export interface TripScheduleStopInput {
  id: string;
  name: string;
  lat?: number;
  lng?: number;
  /** Minutes to spend AT this destination. Undefined (a legacy stop, or
   *  one never given a value) falls back to DEFAULT_VISIT_MINUTES and is
   *  always reported back as an estimate regardless of
   *  `visitMinutesIsEstimate`. */
  visitMinutes?: number;
  /** Undefined is treated as "estimate" (true) — the conservative default,
   *  matching how the Add Destination drawer itself restores this field. */
  visitMinutesIsEstimate?: boolean;
  /** "HH:MM" — something is planned here until this time on the day of the
   *  visit (lunch, an activity), so the group doesn't leave before it. Only
   *  ever lengthens a visit, and only for a stop without an overnight stay. */
  stayUntil?: string;
  overnight: boolean;
  nights: number;
}

export interface TripScheduleInput {
  startLocation: TripScheduleLocation;
  /** Authoritative per Phase 2 rule 1 — the engine never schedules a stop
   *  before this date, and flags (never silently extends) anything that
   *  would fall after `tripEndDate`. */
  tripStartDate: string;
  tripEndDate: string;
  /** "HH:MM". Missing is reported as a trip-level warning and defaulted to
   *  DEFAULT_START_TIME — never silently assumed without saying so. */
  startTime?: string;
  /** "HH:MM" — the time travel resumes on the calendar day AFTER an
   *  overnight stop (Phase 2a-fix). Deliberately a separate input from
   *  `startTime`: the trip's very first departure and every later
   *  post-overnight departure are two distinct concepts that happen to
   *  share a sensible default, not one setting. Missing is reported as a
   *  warning (per stop where it actually applies) and defaulted to
   *  DEFAULT_NEXT_DAY_RESUME_TIME — never silently assumed. */
  nextDayResumeTime?: string;
  /** "HH:MM" — the time by which the traveler must be back at
   *  `startLocation` on `tripEndDate`. Per Phase 2 rule 10, no universal
   *  deadline (e.g. 20:00) is ever assumed when this is absent — the
   *  return journey is simply reported as unconstrained-by-deadline. */
  returnDeadline?: string;
  /** Order is never changed by this function (rule 6). */
  stops: TripScheduleStopInput[];
  /** Forward legs only, one per stop, in the same `roadLegs[i]` = "the
   *  leg ending at stops[i], departing from stops[i-1] or from
   *  startLocation when i === 0" convention lib/itinerary.ts's
   *  buildRoadLegsForItinerary already produces — so that function's
   *  output can be passed straight in once this is wired up. */
  roadLegs?: (RouteLeg | undefined)[];
  /** The journey from the last stop back to `startLocation` — a separate
   *  parameter rather than one more trailing roadLegs entry, so a caller
   *  that has only computed the forward legs doesn't have to reshape
   *  anything to pass what it has. */
  returnLeg?: RouteLeg;
}

// ---------------------------------------------------------------------
// Outputs
// ---------------------------------------------------------------------

export type StopScheduleStatus =
  | "scheduled"
  /** This stop's own leg, or an earlier stop's leg in the chain, had no
   *  usable road route — rule 8 forbids inventing a time for it, so
   *  everything from that point on is reported as unknown rather than
   *  guessed. */
  | "unscheduled_missing_route"
  /** Travel + visit time place this stop on a calendar date after
   *  `tripEndDate`. Still fully reported (rule 7) — never dropped,
   *  reordered, or used to silently push the trip's dates out. */
  | "exceeds_trip_dates";

export interface ScheduledStopTravel {
  distanceKm: number | null;
  durationMin: number | null;
  available: boolean;
}

export interface ScheduledStop {
  id: string;
  name: string;
  /** Calendar date this stop is visited on — null only when `status` is
   *  "unscheduled_missing_route". */
  date: string | null;
  arrivalTime: string | null;
  visitStartTime: string | null;
  /** When the on-site visit itself concluded — unaffected by any
   *  overnight transition below. For an `overnight` stop this is often
   *  earlier than `departureTime`/`departureDate` (Phase 2a-fix): the
   *  visit can end in the evening while the traveler doesn't actually
   *  leave for the next destination until the following morning. */
  visitEndTime: string | null;
  /** When the traveler actually leaves this location for the next leg
   *  (another stop, or the return journey). Equal to `date`/`visitEndTime`
   *  for a non-overnight stop; the calendar day after `visitEndTime`'s
   *  date (or `nights` days after it) at the resume time for an overnight
   *  one — see the overnight-transition comment in computeTripSchedule. */
  departureTime: string | null;
  departureDate: string | null;
  /** The value actually used for scheduling — either the caller's own
   *  `visitMinutes` or DEFAULT_VISIT_MINUTES, lengthened by `stayUntil`. */
  visitMinutes: number;
  visitMinutesIsEstimate: boolean;
  travel: ScheduledStopTravel;
  overnight: boolean;
  nights: number;
  status: StopScheduleStatus;
  warnings: string[];
}

export interface TripScheduleDay {
  date: string;
  /** 1-based count of calendar days since `tripStartDate` — NOT a count
   *  of accumulated `nights` (rule 4: overnight must never fabricate an
   *  extra day). */
  dayIndex: number;
  stopIds: string[];
}

export interface ReturnJourney {
  fromStopId: string | null;
  travel: ScheduledStopTravel;
  departureTime: string | null;
  departureDate: string | null;
  arrivalTime: string | null;
  arrivalDate: string | null;
  /** null when no `returnDeadline` was given — "not applicable", not
   *  "passed". */
  withinDeadline: boolean | null;
  /** Always evaluated, independent of `returnDeadline` — rule 1 (trip
   *  dates are authoritative) applies to the return leg too. */
  withinTripDates: boolean | null;
}

export interface TripScheduleTotals {
  /** Sums only legs that actually resolved ("ok") — mirrors
   *  lib/routing.ts's summarizeLegs convention. Excludes the return leg;
   *  see `returnJourney` for that. */
  travelDistanceKm: number;
  travelDurationMin: number;
  visitMinutes: number;
  /** False if any forward leg (or the return leg, when relevant) was
   *  unavailable — i.e. the totals above are a partial sum, not the
   *  whole trip's real total. */
  travelDataComplete: boolean;
}

export interface TripSchedule {
  status: "not_generated" | "ok" | "infeasible";
  stops: ScheduledStop[];
  days: TripScheduleDay[];
  totals: TripScheduleTotals;
  returnJourney: ReturnJourney;
  feasible: boolean;
  /** Trip-level notices: missing start time, missing return deadline,
   *  etc. Per-stop notices live on each ScheduledStop instead. */
  warnings: string[];
}

/** An editable scheduling default, not a claimed fact — see the identical
 *  reasoning for lib/itinerary.ts's DEFAULT_DAY_START, which this
 *  intentionally matches so a trip with no explicit start time behaves
 *  the same way in both places. */
export const DEFAULT_START_TIME = "08:00";

/** An editable scheduling default for when travel resumes the calendar
 *  day after an overnight stop (Phase 2a-fix) — deliberately its own
 *  constant, not a reuse of DEFAULT_START_TIME, even though the values
 *  happen to match today; see `nextDayResumeTime` on TripScheduleInput for
 *  why these are kept conceptually separate. Not a sleep-duration
 *  calculation — it says nothing about how long the stay is, only what
 *  time the clock resumes at once `nights` have elapsed. */
export const DEFAULT_NEXT_DAY_RESUME_TIME = "08:00";

/** Matches components/trips/add-destination-drawer.tsx's own
 *  DEFAULT_VISIT_MINUTES constant. Duplicated rather than imported — that
 *  file is a screen component and Phase 2a must not modify or depend on
 *  any existing screen. Keep this value in sync if that one ever changes. */
export const DEFAULT_VISIT_MINUTES = 120;

function emptySchedule(): TripSchedule {
  return {
    status: "not_generated",
    stops: [],
    days: [],
    totals: { travelDistanceKm: 0, travelDurationMin: 0, visitMinutes: 0, travelDataComplete: true },
    returnJourney: {
      fromStopId: null,
      travel: { distanceKm: null, durationMin: null, available: false },
      departureTime: null,
      departureDate: null,
      arrivalTime: null,
      arrivalDate: null,
      withinDeadline: null,
      withinTripDates: null,
    },
    feasible: true,
    warnings: [],
  };
}

/** A time-of-day cursor paired with the calendar date it falls on —
 *  `null` once a leg with no route data breaks the chain, since nothing
 *  after that point can be dated without inventing a number (rule 8). */
interface Cursor {
  date: string;
  minutesOfDay: number;
}

function advance(cursor: Cursor, minutes: number): Cursor {
  const total = cursor.minutesOfDay + minutes;
  const daysForward = Math.floor(total / 1440);
  const minutesOfDay = total - daysForward * 1440;
  return { date: daysForward === 0 ? cursor.date : addDaysIso(cursor.date, daysForward), minutesOfDay };
}

/**
 * Phase 2a-fix — the overnight state transition. Called once per stop,
 * right after that stop's own visit-end cursor is known, to produce the
 * cursor the NEXT leg (to another stop, or the return journey) actually
 * departs from.
 *
 * A non-overnight stop passes `visitEnd` through unchanged — travel to
 * the next leg begins immediately, exactly as before this fix.
 *
 * An overnight stop advances the calendar date by `max(1, nights)` days
 * from `visitEnd.date` (not a sleep-duration calculation — see
 * DEFAULT_NEXT_DAY_RESUME_TIME) and resets the time-of-day to the
 * configured (or defaulted, flagged) resume time. `nights <= 0` on an
 * overnight stop still advances by exactly 1 day — "overnight" itself
 * means at least one night elapses regardless of what `nights` says.
 */
function applyOvernightTransition(visitEnd: Cursor, nights: number, resumeTime: string): Cursor {
  const daysToAdvance = Math.max(1, nights);
  return { date: addDaysIso(visitEnd.date, daysToAdvance), minutesOfDay: toMinutes(resumeTime) };
}

/**
 * Computes a time-aware schedule for an ordered list of destinations.
 * Pure: no I/O, no randomness, no clock reads — every output is a
 * deterministic function of the inputs. Does not reorder, drop, or add
 * stops, and never extends `tripEndDate` — it only ever reports whether
 * what was given fits.
 */
export function computeTripSchedule(input: TripScheduleInput): TripSchedule {
  const { startLocation, tripStartDate, tripEndDate, startTime, nextDayResumeTime, returnDeadline, stops, roadLegs, returnLeg } = input;

  if (stops.length === 0) return emptySchedule();

  const tripWarnings: string[] = [];
  const effectiveStartTime = startTime ?? DEFAULT_START_TIME;
  if (!startTime) {
    tripWarnings.push(
      `No trip start time was provided — using a default of ${DEFAULT_START_TIME}. This is a scheduling default, not a confirmed start time.`
    );
  }
  const effectiveResumeTime = nextDayResumeTime ?? DEFAULT_NEXT_DAY_RESUME_TIME;
  if (!returnDeadline) {
    tripWarnings.push(
      "No return deadline was provided — the return journey is scheduled without a time constraint to flag against."
    );
  }

  let cursor: Cursor | null = { date: tripStartDate, minutesOfDay: toMinutes(effectiveStartTime) };
  const scheduledStops: ScheduledStop[] = [];
  let sumDistanceKm = 0;
  let sumDurationMin = 0;
  let sumVisitMinutes = 0;
  let forwardLegsComplete = true;

  for (let i = 0; i < stops.length; i++) {
    const stop = stops[i];
    const warnings: string[] = [];

    let visitMinutes = stop.visitMinutes ?? DEFAULT_VISIT_MINUTES;
    const visitMinutesIsEstimate = stop.visitMinutes === undefined ? true : (stop.visitMinutesIsEstimate ?? true);
    if (stop.visitMinutes === undefined) {
      warnings.push(`No visit duration was set for ${stop.name} — using a default estimate of ${DEFAULT_VISIT_MINUTES} minutes.`);
    } else if (visitMinutesIsEstimate) {
      warnings.push(`Visit duration for ${stop.name} is an estimate, not a confirmed value.`);
    }

    const leg = roadLegs?.[i];
    const legAvailable = leg?.status === "ok";
    const travel: ScheduledStopTravel = {
      distanceKm: legAvailable ? leg.distanceKm : null,
      durationMin: legAvailable ? leg.durationMin : null,
      available: legAvailable,
    };
    if (legAvailable) {
      sumDistanceKm += leg.distanceKm;
      sumDurationMin += leg.durationMin;
    } else {
      forwardLegsComplete = false;
      const from = i === 0 ? startLocation.name : stops[i - 1].name;
      warnings.push(`Road travel time from ${from} to ${stop.name} is unavailable — this leg was not invented.`);
    }

    if (cursor === null || !legAvailable) {
      sumVisitMinutes += visitMinutes;
      // Either an earlier leg already broke the chain, or this one just
      // did — either way nothing downstream of it can be dated.
      cursor = null;
      scheduledStops.push({
        id: stop.id,
        name: stop.name,
        date: null,
        arrivalTime: null,
        visitStartTime: null,
        visitEndTime: null,
        departureTime: null,
        departureDate: null,
        visitMinutes,
        visitMinutesIsEstimate,
        travel,
        overnight: stop.overnight,
        nights: stop.nights,
        status: "unscheduled_missing_route",
        warnings,
      });
      continue;
    }

    const arrival = advance(cursor, travel.durationMin ?? 0);
    if (stop.stayUntil && !stop.overnight) {
      visitMinutes = Math.max(visitMinutes, toMinutes(stop.stayUntil) - arrival.minutesOfDay);
    }
    sumVisitMinutes += visitMinutes;
    const visitEnd = advance(arrival, visitMinutes);
    // `date` is deliberately the arrival date (which day the traveler
    // reaches this stop), not the visit-end date — a long visit can start
    // within the trip's window and still not be DONE until after it, which
    // is a distinct, still-worth-flagging condition from never arriving at
    // all. exceedsTripDates below is checked against the later of the two,
    // since a visit that isn't finished by the trip's last day doesn't fit
    // either, even if arrival itself was fine.
    const exceedsTripDates = !dateAtOrBefore(visitEnd.date, tripEndDate);
    if (exceedsTripDates) {
      warnings.push(
        arrival.date === visitEnd.date
          ? `${stop.name} would fall on ${arrival.date}, after the trip's last day (${tripEndDate}).`
          : `Visiting ${stop.name} would not finish until ${visitEnd.date}, after the trip's last day (${tripEndDate}).`
      );
    }

    // Phase 2a-fix — the overnight state transition. `departure` (not
    // `visitEnd`) is what the NEXT leg — another stop, or the return
    // journey — actually departs from, so an overnight stop's rest is
    // respected uniformly for both cases without special-casing the last
    // stop separately.
    const departure = stop.overnight ? applyOvernightTransition(visitEnd, stop.nights, effectiveResumeTime) : visitEnd;
    if (stop.overnight && !nextDayResumeTime) {
      warnings.push(
        `No next-day resume time was provided for departing ${stop.name} after this overnight stay — using a default of ${DEFAULT_NEXT_DAY_RESUME_TIME}.`
      );
    }

    scheduledStops.push({
      id: stop.id,
      name: stop.name,
      date: arrival.date,
      arrivalTime: fromMinutes(arrival.minutesOfDay),
      visitStartTime: fromMinutes(arrival.minutesOfDay),
      visitEndTime: fromMinutes(visitEnd.minutesOfDay),
      departureTime: fromMinutes(departure.minutesOfDay),
      departureDate: departure.date,
      visitMinutes,
      visitMinutesIsEstimate,
      travel,
      overnight: stop.overnight,
      nights: stop.nights,
      status: exceedsTripDates ? "exceeds_trip_dates" : "scheduled",
      warnings,
    });

    cursor = departure;
  }

  // ---------------------------------------------------------------------
  // Return journey — rule 5. Only computed when the forward chain reached
  // the last stop with a known departure time; otherwise it's exactly as
  // "unavailable" as the rest of the broken chain, not a separate guess.
  // ---------------------------------------------------------------------
  const lastStop = stops[stops.length - 1];
  const lastScheduled = scheduledStops[scheduledStops.length - 1];
  const returnLegAvailable = returnLeg?.status === "ok";
  const returnTravel: ScheduledStopTravel = {
    distanceKm: returnLegAvailable ? returnLeg.distanceKm : null,
    durationMin: returnLegAvailable ? returnLeg.durationMin : null,
    available: returnLegAvailable,
  };

  let returnJourney: ReturnJourney;
  if (cursor !== null && returnLegAvailable) {
    const arrivalBack = advance(cursor, returnTravel.durationMin ?? 0);
    const withinTripDates = dateAtOrBefore(arrivalBack.date, tripEndDate);
    const withinDeadline = returnDeadline
      ? arrivalBack.date < tripEndDate || (arrivalBack.date === tripEndDate && arrivalBack.minutesOfDay <= toMinutes(returnDeadline))
      : null;
    returnJourney = {
      fromStopId: lastStop.id,
      travel: returnTravel,
      departureTime: fromMinutes(cursor.minutesOfDay),
      departureDate: cursor.date,
      arrivalTime: fromMinutes(arrivalBack.minutesOfDay),
      arrivalDate: arrivalBack.date,
      withinDeadline,
      withinTripDates,
    };
    if (!withinTripDates) {
      tripWarnings.push(`The return journey would arrive back at ${startLocation.name} on ${arrivalBack.date}, after the trip's last day (${tripEndDate}).`);
    }
    if (withinDeadline === false) {
      tripWarnings.push(`The return journey would arrive back at ${startLocation.name} at ${fromMinutes(arrivalBack.minutesOfDay)}, after the ${returnDeadline} return deadline.`);
    }
  } else {
    returnJourney = {
      fromStopId: lastStop.id,
      travel: returnTravel,
      departureTime: lastScheduled?.departureTime ?? null,
      departureDate: lastScheduled?.departureDate ?? null,
      arrivalTime: null,
      arrivalDate: null,
      withinDeadline: null,
      withinTripDates: null,
    };
    if (!returnLegAvailable) {
      tripWarnings.push(`Road travel time for the return journey to ${startLocation.name} is unavailable — this leg was not invented.`);
    } else {
      tripWarnings.push(`The return journey's timing is unknown because an earlier leg in the route is missing.`);
    }
  }

  const days: TripScheduleDay[] = [];
  const dayByDate = new Map<string, TripScheduleDay>();
  for (const s of scheduledStops) {
    if (s.date === null) continue;
    let day = dayByDate.get(s.date);
    if (!day) {
      const dayIndex = Math.round((new Date(`${s.date}T00:00:00`).getTime() - new Date(`${tripStartDate}T00:00:00`).getTime()) / 86400000) + 1;
      day = { date: s.date, dayIndex, stopIds: [] };
      dayByDate.set(s.date, day);
      days.push(day);
    }
    day.stopIds.push(s.id);
  }

  const anyStopUnresolved = scheduledStops.some((s) => s.status !== "scheduled");
  const returnUnresolved = returnJourney.withinTripDates === false || returnJourney.withinDeadline === false || (!returnLegAvailable);
  const feasible = !anyStopUnresolved && !returnUnresolved;

  return {
    status: feasible ? "ok" : "infeasible",
    stops: scheduledStops,
    days,
    totals: {
      travelDistanceKm: Math.round(sumDistanceKm * 10) / 10,
      travelDurationMin: sumDurationMin,
      visitMinutes: sumVisitMinutes,
      travelDataComplete: forwardLegsComplete && returnLegAvailable,
    },
    returnJourney,
    feasible,
    warnings: tripWarnings,
  };
}
