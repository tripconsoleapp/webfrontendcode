import {
  ConflictLevel,
  DestinationActivityPlan,
  DestinationStopSummary,
  ItineraryBlock,
  ItineraryConflict,
  ItineraryDay,
  ItineraryDraft,
  ItineraryReturnJourney,
  ItineraryStopSchedule,
  MealInstance,
  ScheduledActivity,
  ServicesDraft,
} from "./listing-draft";
import { getKeralaLocation, distanceBetween, driveHoursBetween } from "./kerala-locations";
import { MEAL_LABELS, mealDayStops } from "./meal-plan";
import { MEAL_WINDOWS } from "./activity-plan";
import { getRoadLeg, getRoadRoute, LatLng, RouteLeg } from "./routing";
import { computeTripSchedule, DEFAULT_START_TIME as ENGINE_DEFAULT_START_TIME, ScheduledStop, TripSchedule, TripScheduleInput, TripScheduleStopInput } from "./trip-schedule";

// ---------------------------------------------------------------------
// Time helpers — all times are "HH:MM" 24h strings for one calendar date.
// ---------------------------------------------------------------------

function toMinutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function fromMinutes(total: number) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(total)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// Parses in explicit LOCAL midnight (never UTC) and formats back from local
// date fields, so calendar-day arithmetic never round-trips through UTC —
// the previous new Date(iso)/toISOString() round-trip could stop advancing
// the date entirely when `iso` landed on a DST spring-forward day in a
// negative-UTC-offset timezone (e.g. America/Los_Angeles, America/New_York).
// Anything that isn't a genuine YYYY-MM-DD calendar date, or a non-integer
// `days`, is returned unchanged rather than thrown or replaced.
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

export function generateBlockId() {
  return `blk_${Math.random().toString(36).slice(2, 10)}`;
}

export interface TripDayDate {
  dayIndex: number;
  destinationId: string;
  destinationName: string;
  date: string;
}

/** One entry per individual trip day — a 2-night stop produces 2 entries.
 *  The same numbering the meal-planning flow already uses, so "Day 3" means
 *  the same thing everywhere in the app. */
export function computeTripDayDates(stops: DestinationStopSummary[], tripStartDate: string): TripDayDate[] {
  const out: TripDayDate[] = [];
  let cursor = tripStartDate;
  let dayIndex = 1;
  for (const stop of stops) {
    for (let n = 0; n < stop.nights; n++) {
      out.push({ dayIndex, destinationId: stop.id, destinationName: stop.name, date: cursor });
      cursor = addDaysIso(cursor, 1);
      dayIndex++;
    }
  }
  return out;
}

/** Maps each legacy nights-only day index (lib/meal-plan.ts's own numbering,
 *  unchanged by Phase 2c) onto the real calendar date it falls on — using the
 *  ALREADY-GENERATED itinerary's own per-destination arrival dates as the
 *  source of truth (Phase 2c-fix).
 *
 *  This is deliberately NOT a second, independent replay of
 *  `computeTripDayDates`'s own date cursor: that cursor assigns dates purely
 *  by counting consecutive calendar days from `tripStartDate` (one per
 *  night, across every stop, in order) with zero awareness of day-visits or
 *  travel time — so its dates are numerically identical to treating the
 *  legacy dayIndex as a raw calendar-day offset, which is exactly the
 *  mismatch this function exists to correct. Using it as the "real date"
 *  source would silently reproduce the original bug under another name.
 *
 *  Instead: for each stop, in order, replay the SAME per-stop night count
 *  lib/meal-plan.ts used to assign `dayIndex` values (`stop.nights`
 *  consecutive indices per stop), but anchor night 0 of each stop to that
 *  destination's REAL arrival date — read from the already-generated
 *  itinerary's `stopSchedules` (each destination's arrival appears exactly
 *  once, on the day it actually lands per the central scheduling engine,
 *  day-visits and travel time included) — rather than a synthetic date. */
export function legacyMealDateMap(stops: DestinationStopSummary[], days: ItineraryDay[]): Map<number, string> {
  const realArrivalDateByDestination = new Map<string, string>();
  for (const day of days) {
    for (const sched of day.stopSchedules ?? []) {
      if (!realArrivalDateByDestination.has(sched.destinationId)) {
        realArrivalDateByDestination.set(sched.destinationId, day.date);
      }
    }
  }
  return buildLegacyMealDateMap(stops, realArrivalDateByDestination);
}

/** The shared core of `legacyMealDateMap`, factored out (Phase 2e-b) so
 *  `generateItinerary()` can call it with the engine's own per-destination
 *  arrival dates directly — it builds the itinerary's `days`/`stopSchedules`
 *  in the first place, so it can't wait for that output to exist first the
 *  way `legacyMealDateMap`'s own (unchanged) public callers do. Same exact
 *  per-stop night-counting replay either way; this is not a second,
 *  independent date calculation. */
function buildLegacyMealDateMap(stops: DestinationStopSummary[], realArrivalDateByDestination: Map<string, string>): Map<number, string> {
  const map = new Map<number, string>();
  let legacyIndex = 1;
  for (const stop of mealDayStops(stops)) {
    const arrivalDate = realArrivalDateByDestination.get(stop.id);
    for (let n = 0; n < stop.nights; n++) {
      if (arrivalDate) map.set(legacyIndex, addDaysIso(arrivalDate, n));
      legacyIndex++;
    }
  }
  return map;
}

/** When a meal is eaten at a stop. A day visit can arrive after the usual
 *  window opens, so the meal then starts on arrival; more than an hour after
 *  the window closes it is left where it was, to show up as a conflict. */
function mealTimes(mealType: MealInstance["mealType"], overnight: boolean, arrivalTime: string | null): [string, string] {
  const [start, end] = MEAL_WINDOWS[mealType];
  if (overnight || !arrivalTime) return [start, end];
  const arrival = toMinutes(arrivalTime);
  if (arrival <= toMinutes(start) || arrival > toMinutes(end) + 60) return [start, end];
  return [arrivalTime, fromMinutes(Math.max(toMinutes(end), arrival + 60))];
}

/** Runs the scheduling engine so that a day visit lasts until the meals and
 *  activities planned there are over, instead of the group leaving while
 *  lunch is still to come. Stops are settled in route order, because a longer
 *  visit moves every later arrival. Overnight stops are untouched. */
export function scheduleAroundPlans(
  input: TripScheduleInput,
  services: Pick<ServicesDraft, "restaurant" | "activities">
): TripSchedule {
  const stops = [...input.stops];
  let schedule = computeTripSchedule(input);
  // Meal days follow `mealDayStops`: a route with a night has none on its day visits.
  const mealStopId = stops.some((s) => s.nights > 0) ? null : stops[0]?.id;
  for (let i = 0; i < stops.length; i++) {
    const at = schedule.stops[i];
    if (at.overnight || !at.date || !at.arrivalTime) continue;
    const ends: string[] = [];
    if (at.id === mealStopId) {
      for (const meal of services.restaurant.meals) {
        if (meal.status !== "confirmed" || meal.destinationId !== at.id || meal.dayIndex !== 1) continue;
        ends.push(mealTimes(meal.mealType, false, at.arrivalTime)[1]);
      }
    }
    const plan = services.activities.destinations.find((d) => d.destinationId === at.id);
    if (plan?.status === "has_activities") {
      for (const a of plan.activities) {
        if (a.date === at.date) ends.push(a.endTime > a.startTime ? a.endTime : "23:59");
      }
    }
    if (ends.length === 0) continue;
    stops[i] = { ...stops[i], stayUntil: ends.sort()[ends.length - 1] };
    schedule = computeTripSchedule({ ...input, stops });
  }
  return schedule;
}

/** Shared by the arrivals and stays loops in `generateItinerary()` (Phase
 *  2e-e) so a confirmed meal is placed on ANY night of a multi-night stay,
 *  not only arrival day — before this, a meal confirmed for night 2+ of a
 *  stop was never placed into any block at all, since the stays loop had no
 *  meal-matching code of its own. Reuses the exact same `mealDateMap`
 *  lookup and destinationId-first matching discipline Phase 2e-b already
 *  established for arrivals (see that call site's own comment for why
 *  destinationId must be checked before date: a day where more than one
 *  stop is "current" — an arrival overlapping another stop's stay night —
 *  could otherwise mis-tag a meal to the wrong destination). Each
 *  `dayIndex`'s mapped date is unique to one stop's one night, so a given
 *  meal can only ever match in exactly one of the two call sites, never
 *  both — this cannot produce a duplicate block. */
function pushConfirmedMealBlocks(
  blocks: ItineraryBlock[],
  meals: MealInstance[],
  s: ScheduledStop,
  date: string,
  mealDateMap: Map<number, string>
) {
  for (const meal of meals) {
    if (meal.status !== "confirmed" || meal.destinationId !== s.id) continue;
    if (mealDateMap.get(meal.dayIndex) !== date) continue;
    const [start, end] = mealTimes(meal.mealType, s.overnight, s.arrivalTime);
    blocks.push({
      id: generateBlockId(),
      type: "meal",
      title: MEAL_LABELS[meal.mealType],
      subtitle: meal.restaurant?.name,
      destinationId: s.id,
      date,
      startTime: start,
      endTime: end,
      imageUrl: meal.restaurant?.imageUrl,
      sourceType: "meal",
      sourceId: `${meal.dayIndex}-${meal.mealType}`,
      participants: meal.participantCount,
      price: meal.total,
      locked: true,
    });
  }
}

/** The "Add Block" drawer's activity search (Phase 2c-fix) — searches every
 *  destination a day touches, in order, instead of only the day's legacy
 *  singular `destinationId`. A day-visit destination with no catalogued
 *  activities no longer hides another destination's real content on the
 *  same day. Each result carries the destination it actually belongs to, so
 *  the block created from it is associated correctly rather than defaulting
 *  to the first destination. */
export function findAvailableActivitiesForAddBlock(
  destinationIds: string[],
  destinations: DestinationActivityPlan[],
  date: string,
  existingActivitySourceIds: string[]
): { activity: ScheduledActivity; destinationId: string }[] {
  return destinationIds.flatMap((id) => {
    const dest = destinations.find((d) => d.destinationId === id);
    return (dest?.activities ?? [])
      .filter((a) => a.date === date && !existingActivitySourceIds.includes(a.id))
      .map((activity) => ({ activity, destinationId: id }));
  });
}

/** The "Add Block" drawer's meal search (Phase 2c-fix). Matches a confirmed
 *  meal by its actual calendar date — via `legacyMealDateMap` — instead of
 *  comparing the meal's legacy nights-only `dayIndex` against the itinerary
 *  day's engine-based `dayIndex`, which can diverge once day-visits or
 *  travel time are involved. Also requires the meal's own `destinationId`
 *  to be one of the day's destinations, so a meal from an unrelated day
 *  that happens to share a legacy dayIndex can never leak in. */
export function findAvailableMealsForAddBlock(
  meals: MealInstance[],
  destinationIds: string[],
  date: string,
  mealDateMap: Map<number, string>,
  existingMealSourceIds: string[]
): MealInstance[] {
  return meals.filter(
    (m) =>
      m.status === "confirmed" &&
      destinationIds.includes(m.destinationId) &&
      !existingMealSourceIds.includes(`${m.dayIndex}-${m.mealType}`) &&
      mealDateMap.get(m.dayIndex) === date
  );
}

// ---------------------------------------------------------------------
// Conflict validation — re-run after every add/edit/remove/reorder.
// ---------------------------------------------------------------------

const TIMED_TYPES = new Set(["travel", "activity", "meal", "check_in", "check_out", "hidden_gem", "custom"]);

function overlaps(a: ItineraryBlock, b: ItineraryBlock) {
  return toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(b.startTime) < toMinutes(a.endTime);
}

export function validateDayConflicts(blocks: ItineraryBlock[]): ItineraryConflict[] {
  const timed = blocks.filter((b) => TIMED_TYPES.has(b.type) && b.type !== "free_time");
  const conflicts: ItineraryConflict[] = [];
  const sorted = [...timed].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));

  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i];
      const b = sorted[j];
      if (overlaps(a, b)) {
        conflicts.push({
          id: `conf_${a.id}_${b.id}`,
          level: "error",
          message: `${a.title} overlaps with ${b.title}.`,
          blockIds: [a.id, b.id],
        });
      }
    }
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (overlaps(a, b)) continue;
    const gap = toMinutes(b.startTime) - toMinutes(a.endTime);
    if (gap > 0 && gap < 30) {
      conflicts.push({
        id: `conf_${a.id}_${b.id}_gap`,
        level: "warning",
        message: `Only ${gap} minutes between ${a.title} and ${b.title}.`,
        blockIds: [a.id, b.id],
      });
    }
  }

  return conflicts;
}

/** Free-time blocks are always derived, never user data — strip any
 *  existing ones and recompute fresh gaps (≥60 min) between the real
 *  scheduled blocks. Keeps free time accurate after every edit instead of
 *  going stale. */
function withFreshFreeTime(blocks: ItineraryBlock[], date: string): ItineraryBlock[] {
  const real = blocks.filter((b) => b.type !== "free_time");
  const timed = real
    .filter((b) => TIMED_TYPES.has(b.type))
    .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
  const stayBlocks = real.filter((b) => b.type === "stay");

  const gaps: ItineraryBlock[] = [];
  for (let i = 0; i < timed.length - 1; i++) {
    const gapStart = toMinutes(timed[i].endTime);
    const gapEnd = toMinutes(timed[i + 1].startTime);
    if (gapEnd - gapStart >= 60) {
      const hours = Math.round(((gapEnd - gapStart) / 60) * 10) / 10;
      gaps.push({
        id: generateBlockId(),
        type: "free_time",
        title: "Free Time",
        subtitle: `${hours} ${hours === 1 ? "hour" : "hours"} available`,
        destinationId: timed[i].destinationId,
        date,
        startTime: fromMinutes(gapStart),
        endTime: fromMinutes(gapEnd),
        locked: false,
      });
    }
  }

  return [...timed, ...gaps, ...stayBlocks];
}

/** The single recompute path for any mutation (add/edit/remove/move) —
 *  refreshes free time and conflicts together so they can never drift
 *  apart from the actual block list. */
export function recomputeDay(day: ItineraryDay): ItineraryDay {
  const blocks = withFreshFreeTime(day.blocks, day.date);
  return { ...day, blocks, conflicts: validateDayConflicts(blocks) };
}

function timedSorted(blocks: ItineraryBlock[]) {
  return blocks
    .filter((b) => TIMED_TYPES.has(b.type) && b.type !== "free_time")
    .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
}

/** Swaps this block's time slot with its chronological neighbor — a real
 *  reschedule (not just a visual shuffle), so conflict/free-time
 *  recomputation stays meaningful. */
export function moveBlock(day: ItineraryDay, blockId: string, direction: "earlier" | "later"): ItineraryDay {
  const sorted = timedSorted(day.blocks);
  const index = sorted.findIndex((b) => b.id === blockId);
  if (index === -1) return day;
  const neighborIndex = direction === "earlier" ? index - 1 : index + 1;
  if (neighborIndex < 0 || neighborIndex >= sorted.length) return day;
  const a = sorted[index];
  const b = sorted[neighborIndex];
  const nextBlocks = day.blocks.map((blk) => {
    if (blk.id === a.id) return { ...blk, startTime: b.startTime, endTime: b.endTime };
    if (blk.id === b.id) return { ...blk, startTime: a.startTime, endTime: a.endTime };
    return blk;
  });
  return recomputeDay({ ...day, blocks: nextBlocks });
}

// ---------------------------------------------------------------------
// Generation — reads the four services + real destination/date data and
// produces a chronological draft. Never invents price/distance/rating;
// only uses conventional, editable default times where no source of
// truth exists for a schedule anchor.
// ---------------------------------------------------------------------

export interface GenerationInput {
  /** Every destination in route order, INCLUDING day-visits (`nights === 0`)
   *  — Phase 2c. Callers should pass `useTripContext()`'s `allStops`, not
   *  `stops` (which stays nights-filtered for Hotel/Restaurant/Activity). */
  stops: DestinationStopSummary[];
  startDate: string;
  /** Required (Phase 2c) — the central engine's `tripEndDate`, authoritative
   *  for feasibility. Both itinerary screens always have this from
   *  useTripContext(), so there's no legacy caller without it. */
  endDate: string;
  /** "HH:MM", optional — Trip Basics' start time (Phase 2b). Missing is
   *  handled entirely inside computeTripSchedule (a flagged default), never
   *  assumed here. */
  startTime?: string;
  /** "HH:MM", optional — Trip Basics' preferred return time (Phase 2b).
   *  Never a dropped/altered stop when missed; only ever a reported
   *  feasibility flag. */
  returnDeadline?: string;
  startLocationId: string;
  startLocationName: string;
  services: ServicesDraft;
  /** Optional and additive — real road legs for [start, ...stops], in
   *  order, from lib/routing.ts's getRoadRoute (the same OSRM-backed
   *  function and figures the Destinations & Route page itself uses). When
   *  supplied, a transition day's travel block reuses this instead of the
   *  straight-line KERALA_LOCATIONS estimate, and no longer requires both
   *  leg endpoints to be one of that fixed catalog's 6 entries. Omitted —
   *  the only case for a draft saved before stops carried lat/lng — falls
   *  back to the previous catalog-only behavior unchanged. See
   *  buildRoadLegsForItinerary below for how callers build this. */
  roadLegs?: RouteLeg[];
  /** Optional and additive (Phase 2c) — the real road leg from the last
   *  destination back to the start location, from buildReturnLegForItinerary
   *  below. Omitted falls back to the same straight-line catalog estimate
   *  forward legs already use, or — if that isn't available either — an
   *  honestly "unavailable" return leg (never invented). */
  returnLeg?: RouteLeg;
}

/** Fetches the real road legs for a trip's start→stops sequence, for
 *  generateItinerary's optional `roadLegs` input — the same
 *  lib/routing.ts getRoadRoute call the Destinations & Route page already
 *  uses (lib/use-road-route.ts), just invoked once up front here instead
 *  of from a React effect. Returns undefined (never a partial/misaligned
 *  array) whenever the start or any stop is missing a real lat/lng, so
 *  generateItinerary's caller can cleanly fall back to the legacy
 *  catalog-based estimate for that case. */
export async function buildRoadLegsForItinerary(
  startLat: number | undefined,
  startLng: number | undefined,
  stops: DestinationStopSummary[],
  signal?: AbortSignal
): Promise<RouteLeg[] | undefined> {
  if (!Number.isFinite(startLat) || !Number.isFinite(startLng)) return undefined;
  if (stops.some((s) => !Number.isFinite(s.lat) || !Number.isFinite(s.lng))) return undefined;
  if (stops.length === 0) return undefined;

  const points: LatLng[] = [
    { lat: startLat as number, lng: startLng as number },
    ...stops.map((s) => ({ lat: s.lat as number, lng: s.lng as number })),
  ];

  try {
    return await getRoadRoute(points, signal);
  } catch (err) {
    if ((err as Error)?.name === "AbortError") throw err;
    return undefined;
  }
}

/** A destination's straight-line fallback road leg, built from the fixed
 *  KERALA_LOCATIONS catalog — the same (clearly estimated, never presented
 *  as a real road distance) figures generateItinerary has always fallen
 *  back to when no real OSRM leg is available for a pairing. Returns
 *  undefined when either end isn't a catalog entry (or they're the same
 *  place), exactly like the inline fallback this replaces. Reused for both
 *  forward legs and the return leg so the engine sees one consistent
 *  RouteLeg shape regardless of source. Exported (Phase 2d) so
 *  lib/hotel-stays.ts's computeHotelStayDates() can reuse the identical
 *  estimate tier instead of inventing a second, inconsistent one. */
export function buildCatalogFallbackLeg(fromId: string | undefined, toId: string): RouteLeg | undefined {
  const fromLoc = fromId ? getKeralaLocation(fromId) : undefined;
  const toLoc = getKeralaLocation(toId);
  if (!fromLoc || !toLoc || fromLoc.id === toLoc.id) return undefined;
  const distanceKm = distanceBetween(fromLoc, toLoc);
  const hours = driveHoursBetween(fromLoc, toLoc);
  return {
    status: "ok",
    from: { lat: fromLoc.lat, lng: fromLoc.lng },
    to: { lat: toLoc.lat, lng: toLoc.lng },
    coordinates: [],
    distanceKm,
    durationMin: Math.max(1, Math.round(hours * 60)),
  } as unknown as RouteLeg;
}

/** Fetches the real return-journey road leg (last destination back to the
 *  trip's start location) for generateItinerary's optional `returnLeg`
 *  input — Phase 2c. Mirrors buildRoadLegsForItinerary's own
 *  undefined-when-coordinates-are-missing contract: generateItinerary
 *  falls back to the straight-line catalog estimate itself when this
 *  returns undefined, exactly as it already does for forward legs. */
export async function buildReturnLegForItinerary(
  lastStop: DestinationStopSummary | undefined,
  startLat: number | undefined,
  startLng: number | undefined,
  signal?: AbortSignal
): Promise<RouteLeg | undefined> {
  if (!lastStop) return undefined;
  if (!Number.isFinite(startLat) || !Number.isFinite(startLng)) return undefined;
  if (!Number.isFinite(lastStop.lat) || !Number.isFinite(lastStop.lng)) return undefined;

  try {
    return await getRoadLeg(
      { lat: lastStop.lat as number, lng: lastStop.lng as number },
      { lat: startLat as number, lng: startLng as number },
      signal
    );
  } catch (err) {
    if ((err as Error)?.name === "AbortError") throw err;
    return undefined;
  }
}

/** Same calendar-day-offset formula lib/trip-schedule.ts's
 *  computeTripSchedule uses internally for TripScheduleDay.dayIndex, so a
 *  date computed anywhere in this file (including dates the engine never
 *  saw, like a destination's extra stay nights or its checkout day) gets
 *  the identical day number the engine would assign it. */
function dayIndexForDate(date: string, tripStartDate: string): number {
  return Math.round((new Date(`${date}T00:00:00`).getTime() - new Date(`${tripStartDate}T00:00:00`).getTime()) / 86400000) + 1;
}

/** The destination order an itinerary was actually generated for, recovered
 *  from the days themselves (first-appearance order of every destination
 *  touched, not just the first one per day — a day can host more than one
 *  destination since Phase 2c; `destinationIds` holds the full set, with
 *  `destinationId` alone as the fallback for an itinerary generated before
 *  that field existed) — no separate stored field to drift out of sync
 *  with `days`. Used to detect when the Organizer's current destination
 *  order (or set) no longer matches what this itinerary was built from,
 *  e.g. after a reorder made post-generation. */
export function generatedStopOrder(itinerary: ItineraryDraft): string[] {
  const order: string[] = [];
  for (const day of itinerary.days) {
    const ids = day.destinationIds && day.destinationIds.length > 0 ? day.destinationIds : [day.destinationId];
    for (const id of ids) {
      if (order[order.length - 1] !== id) order.push(id);
    }
  }
  return order;
}

/** True when the Organizer's current destination order/set no longer
 *  matches the order this itinerary was generated for — e.g. a reorder, add,
 *  or remove happened after the itinerary was built. An itinerary with no
 *  days is never "stale" (it's simply not generated yet). */
export function isItineraryOrderStale(itinerary: ItineraryDraft, currentStopIds: string[]): boolean {
  if (itinerary.days.length === 0) return false;
  const generated = generatedStopOrder(itinerary);
  if (generated.length !== currentStopIds.length) return true;
  return generated.some((id, i) => id !== currentStopIds[i]);
}

/**
 * Phase 2c — generateItinerary is now driven by lib/trip-schedule.ts's
 * computeTripSchedule(), the central time-aware scheduling engine, instead
 * of this file's own ad hoc nights-counting cursor. `stops` is expected to
 * be the FULL destination list (day-visits included — see GenerationInput).
 *
 * Phase 2e-b: a confirmed meal's `dayIndex` (lib/meal-plan.ts's own legacy
 * nights-only numbering, Phase 2c explicitly deferred meal/activity
 * day-generation integration) is mapped onto a real calendar date using
 * `buildLegacyMealDateMap` — the same real-arrival-date anchoring
 * `legacyMealDateMap` already used for the Add Block drawer — built here
 * from the engine's own per-stop `date`s (`datedStops`, below) rather than
 * `computeTripDayDates`'s naive sequential cursor. That naive cursor is
 * what let a day-visit (or a long travel leg) push an overnight stop's real
 * arrival a calendar day later than the legacy numbering assumed, causing a
 * confirmed meal to render on the wrong day or, once the real schedule had
 * more transition days than the naive cursor's count, not render at all.
 * `computeTripDayDates` itself is untouched and still exported, used by
 * existing tests — only this function's own internal reliance on it for
 * meal placement was replaced.
 */
export function generateItinerary(input: GenerationInput): ItineraryDraft {
  const { stops, startDate, endDate, startTime, returnDeadline, startLocationId, startLocationName, services, roadLegs, returnLeg } = input;
  if (stops.length === 0) return { status: "not_generated", generatedAt: null, days: [] };

  const hotelStays = services.hotel.stays;
  const meals = services.restaurant.meals;
  const vehicles = services.vehicle.vehicles;
  const vehicleLabel = vehicles.length === 0 ? undefined : vehicles.length === 1 ? vehicles[0].name : `${vehicles.length} vehicles`;
  const stopIndexById = new Map(stops.map((s, i) => [s.id, i]));

  // ---------------------------------------------------------------------
  // Build the engine's inputs. roadLegs[i]/returnLeg fall back to the same
  // straight-line KERALA_LOCATIONS catalog estimate this file has always
  // used when no real OSRM leg is available — reproduced here as synthetic
  // RouteLeg objects (rather than invented numbers) so the engine sees one
  // consistent shape regardless of source; `estimateFlags`/`returnIsEstimate`
  // track which legs came from the catalog purely for subtitle labeling.
  // ---------------------------------------------------------------------
  const estimateFlags: boolean[] = [];
  const effectiveRoadLegs: (RouteLeg | undefined)[] = stops.map((stop, i) => {
    const real = roadLegs?.[i];
    if (real) {
      estimateFlags[i] = false;
      return real;
    }
    const fromId = i === 0 ? startLocationId : stops[i - 1].id;
    const fallback = buildCatalogFallbackLeg(fromId, stop.id);
    estimateFlags[i] = !!fallback;
    return fallback;
  });

  const lastStop = stops[stops.length - 1];
  let effectiveReturnLeg = returnLeg;
  let returnIsEstimate = false;
  if (!effectiveReturnLeg) {
    const fallback = buildCatalogFallbackLeg(lastStop.id, startLocationId);
    if (fallback) {
      effectiveReturnLeg = fallback;
      returnIsEstimate = true;
    }
  }

  const scheduleStops: TripScheduleStopInput[] = stops.map((s) => ({
    id: s.id,
    name: s.name,
    lat: s.lat,
    lng: s.lng,
    visitMinutes: s.visitMinutes,
    visitMinutesIsEstimate: s.visitMinutesIsEstimate,
    overnight: s.overnight ?? s.nights > 0,
    nights: s.nights,
  }));

  const schedule = scheduleAroundPlans({
    startLocation: { id: startLocationId, name: startLocationName || "the starting point" },
    tripStartDate: startDate,
    tripEndDate: endDate,
    startTime,
    // nextDayResumeTime is deliberately omitted — Trip Basics only collects
    // startTime/returnDeadline (Phase 2b); the engine defaults and flags
    // the resume time itself, exactly as designed.
    returnDeadline,
    stops: scheduleStops,
    roadLegs: effectiveRoadLegs,
    returnLeg: effectiveReturnLeg,
  }, services);

  const scheduledById = new Map<string, ScheduledStop>(schedule.stops.map((s) => [s.id, s]));
  const effectiveStartTime = startTime ?? ENGINE_DEFAULT_START_TIME;

  function travelSubtitle(fromName: string, toName: string, travel: ScheduledStop["travel"], isEstimate: boolean): string {
    if (!travel.available) {
      return `${fromName} → ${toName} · Distance and travel time unavailable for this leg.`;
    }
    const kmLabel = isEstimate ? `~${travel.distanceKm} km (straight-line estimate)` : `${travel.distanceKm} km`;
    return [`${fromName} → ${toName} · ${kmLabel}`, vehicleLabel].filter(Boolean).join(" · ");
  }

  interface DateBucket {
    date: string;
    arrivals: ScheduledStop[];
    stays: ScheduledStop[];
    checkouts: ScheduledStop[];
    hostsReturn: boolean;
  }
  const bucketsByDate = new Map<string, DateBucket>();
  function bucket(date: string): DateBucket {
    let b = bucketsByDate.get(date);
    if (!b) {
      b = { date, arrivals: [], stays: [], checkouts: [], hostsReturn: false };
      bucketsByDate.set(date, b);
    }
    return b;
  }

  const datedStops = schedule.stops.filter((s): s is ScheduledStop & { date: string } => s.date !== null);
  const undatedStops = schedule.stops.filter((s) => s.date === null);

  // Legacy nights-only day numbering (lib/meal-plan.ts's own `dayIndex`,
  // unchanged by this phase), mapped onto each destination's REAL engine
  // arrival date — exactly `legacyMealDateMap`'s own real-arrival-date
  // anchoring (Phase 2c-fix), built here from `datedStops` directly since
  // `days`/`stopSchedules` don't exist yet at this point in generation. A
  // stop the engine couldn't date at all (`undatedStops`) simply has no
  // entry here, same as `legacyMealDateMap`'s existing behavior — its
  // confirmed meals aren't placed, since there is no real date to place
  // them on, not because of a cursor miscount.
  const realArrivalDateByDestination = new Map(datedStops.map((s) => [s.id, s.date]));
  const mealDateMap = buildLegacyMealDateMap(stops, realArrivalDateByDestination);

  for (const s of datedStops) {
    bucket(s.date).arrivals.push(s);
    if (s.overnight) {
      const nightsCount = Math.max(1, s.nights);
      let d = s.date;
      for (let n = 0; n < nightsCount; n++) {
        if (n > 0) bucket(d).stays.push(s);
        d = addDaysIso(d, 1);
      }
      if (s.departureDate) bucket(s.departureDate).checkouts.push(s);
    }
  }

  const returnHostDate = schedule.returnJourney.arrivalDate ?? schedule.returnJourney.departureDate;
  if (returnHostDate) bucket(returnHostDate).hostsReturn = true;

  const sortedDates = Array.from(bucketsByDate.keys()).sort();

  const days: ItineraryDay[] = sortedDates.map((date) => {
    const b = bucketsByDate.get(date)!;
    const blocks: ItineraryBlock[] = [];
    const stopSchedules: ItineraryStopSchedule[] = [];
    const dayIndex = dayIndexForDate(date, startDate);
    const dayConflicts: ItineraryConflict[] = [];

    for (const s of b.arrivals) {
      const idx = stopIndexById.get(s.id) ?? 0;
      const prevName = idx === 0 ? startLocationName || "the starting point" : stops[idx - 1].name;
      const prevScheduled = idx === 0 ? null : scheduledById.get(stops[idx - 1].id) ?? null;
      const title = idx === 0 ? `Depart from ${prevName}` : `Transfer to ${s.name}`;
      const startOfLeg = idx === 0 ? effectiveStartTime : prevScheduled?.departureTime ?? effectiveStartTime;

      blocks.push({
        id: generateBlockId(),
        type: "travel",
        title,
        subtitle: travelSubtitle(prevName, s.name, s.travel, estimateFlags[idx]),
        destinationId: s.id,
        date,
        startTime: startOfLeg,
        endTime: s.arrivalTime ?? startOfLeg,
        sourceType: "vehicle",
        sourceId: vehicles[0]?.id ?? null,
        locked: true,
      });

      if (s.overnight) {
        const thisStay = hotelStays.find((h) => h.destinationId === s.id && h.status === "booked");
        if (thisStay && thisStay.checkIn === date) {
          blocks.push({
            id: generateBlockId(),
            type: "check_in",
            title: "Check-in",
            subtitle: thisStay.hotel?.name,
            destinationId: s.id,
            date,
            startTime: s.visitStartTime ?? s.arrivalTime ?? startOfLeg,
            endTime: s.visitStartTime ?? s.arrivalTime ?? startOfLeg,
            imageUrl: thisStay.hotel?.imageUrl,
            sourceType: "hotel",
            sourceId: s.id,
            price: thisStay.total,
            locked: true,
          });
        }
      }

      stopSchedules.push({
        destinationId: s.id,
        destinationName: s.name,
        arrivalTime: s.arrivalTime,
        visitStartTime: s.visitStartTime,
        visitEndTime: s.visitEndTime,
        departureTime: s.departureTime,
        departureDate: s.departureDate,
        overnight: s.overnight,
        nights: s.nights,
        visitMinutes: s.visitMinutes,
        visitMinutesIsEstimate: s.visitMinutesIsEstimate,
        status: s.status,
        warnings: s.warnings,
      });

      for (const warning of s.warnings) {
        dayConflicts.push({ id: `conf_${s.id}_${generateBlockId()}`, level: "info", message: warning, blockIds: [] });
      }

      const destActivities = services.activities.destinations.find((a) => a.destinationId === s.id);
      if (destActivities?.status === "has_activities") {
        for (const activity of destActivities.activities) {
          if (activity.date !== date) continue;
          // Overlapping the drive is flagged with the other overlaps; an
          // activity that is over before the drive even starts would not be.
          if (!s.overnight && s.arrivalTime && activity.startTime < activity.endTime && activity.endTime <= startOfLeg) {
            dayConflicts.push({
              id: `conf_early_${activity.id}`,
              level: "error",
              message: `${activity.name} is at ${activity.startTime}, before the group reaches ${s.name} at ${s.arrivalTime}.`,
              blockIds: [],
            });
          }
          blocks.push({
            id: generateBlockId(),
            type: "activity",
            title: activity.name,
            subtitle: `${activity.durationHours} ${activity.durationHours === 1 ? "hour" : "hours"}`,
            destinationId: s.id,
            date,
            startTime: activity.startTime,
            endTime: activity.endTime,
            imageUrl: activity.imageUrl,
            sourceType: "activity",
            sourceId: activity.id,
            participants: activity.participants,
            price: activity.total,
            locked: true,
          });
        }
      }

      // Matches Add Block's own `findAvailableMealsForAddBlock` matching
      // style: date via the real-arrival-anchored `mealDateMap`, AND the
      // meal's own `destinationId`, not just a shared legacy dayIndex. The
      // destinationId check also guards a day where more than one stop
      // arrives on the same calendar date (a day-visit sharing a day with
      // the next overnight stop) — without it, a meal matching only by date
      // would be pushed once per arrival that day, each one mis-tagged with
      // whichever stop `s` happened to be iterating rather than the meal's
      // actual destination.
      pushConfirmedMealBlocks(blocks, meals, s, date, mealDateMap);
    }

    for (const s of b.stays) {
      const thisStay = hotelStays.find((h) => h.destinationId === s.id && h.status === "booked");
      if (thisStay) {
        blocks.push({
          id: generateBlockId(),
          type: "stay",
          title: "Staying",
          subtitle: thisStay.hotel?.name,
          destinationId: s.id,
          date,
          startTime: "23:59",
          endTime: "23:59",
          imageUrl: thisStay.hotel?.imageUrl,
          sourceType: "hotel",
          sourceId: s.id,
          locked: true,
        });
      }

      // Phase 2e-e: a confirmed meal for night 2+ of this stay — previously
      // never placed anywhere, since this loop had no meal-matching code at
      // all. Same helper, same mealDateMap, as the arrivals loop above.
      pushConfirmedMealBlocks(blocks, meals, s, date, mealDateMap);
    }

    for (const s of b.checkouts) {
      const thisStay = hotelStays.find((h) => h.destinationId === s.id && h.status === "booked");
      if (thisStay && thisStay.checkOut === date) {
        blocks.push({
          id: generateBlockId(),
          type: "check_out",
          title: "Check-out",
          subtitle: thisStay.hotel?.name,
          destinationId: s.id,
          date,
          startTime: s.departureTime ?? "00:00",
          endTime: s.departureTime ?? "00:00",
          imageUrl: thisStay.hotel?.imageUrl,
          sourceType: "hotel",
          sourceId: s.id,
          locked: true,
        });
      }
    }

    if (b.hostsReturn) {
      const rj = schedule.returnJourney;
      blocks.push({
        id: generateBlockId(),
        type: "travel",
        title: `Return to ${startLocationName || "the starting point"}`,
        subtitle: travelSubtitle(lastStop.name, startLocationName || "the starting point", rj.travel, returnIsEstimate),
        destinationId: startLocationId || lastStop.id,
        date,
        startTime: rj.departureTime ?? "00:00",
        endTime: rj.arrivalTime ?? rj.departureTime ?? "00:00",
        sourceType: "vehicle",
        sourceId: vehicles[0]?.id ?? null,
        locked: true,
      });
      for (const warning of schedule.warnings) {
        dayConflicts.push({ id: `conf_return_${generateBlockId()}`, level: "warning", message: warning, blockIds: [] });
      }
    }

    const touchedOrder = [...b.arrivals, ...b.stays, ...b.checkouts];
    const destinationIds = Array.from(new Set(touchedOrder.map((s) => s.id)));
    const destinationId = destinationIds[0] ?? lastStop.id;
    const destinationName = touchedOrder[0]?.name ?? lastStop.name;

    const blocksWithFreeTime = withFreshFreeTime(blocks, date);
    return {
      dayIndex,
      date,
      destinationId,
      destinationName,
      destinationIds: destinationIds.length > 0 ? destinationIds : [destinationId],
      stopSchedules,
      blocks: blocksWithFreeTime,
      conflicts: [...validateDayConflicts(blocksWithFreeTime), ...dayConflicts],
    };
  });

  // Destinations whose own leg (or an earlier one in the chain) had no
  // usable route data are never dropped — each gets its own trailing day
  // placed right after the last date we could actually compute, honestly
  // labeled as unresolved rather than given an invented date.
  let trailingDayIndex = sortedDates.length > 0 ? dayIndexForDate(sortedDates[sortedDates.length - 1], startDate) + 1 : 1;
  const trailingDate = sortedDates.length > 0 ? sortedDates[sortedDates.length - 1] : startDate;
  for (const s of undatedStops) {
    const idx = stopIndexById.get(s.id) ?? 0;
    const prevName = idx === 0 ? startLocationName || "the starting point" : stops[idx - 1].name;
    const blocks: ItineraryBlock[] = [
      {
        id: generateBlockId(),
        type: "travel",
        title: idx === 0 ? `Depart from ${prevName}` : `Transfer to ${s.name}`,
        subtitle: travelSubtitle(prevName, s.name, s.travel, false),
        destinationId: s.id,
        date: trailingDate,
        startTime: "00:00",
        endTime: "00:00",
        sourceType: "vehicle",
        sourceId: vehicles[0]?.id ?? null,
        locked: true,
      },
    ];
    const conflicts: ItineraryConflict[] = [
      {
        id: `conf_unscheduled_${s.id}`,
        level: "warning",
        message: `${s.name}'s schedule couldn't be computed — route information is missing. This destination hasn't been dropped; the date shown is a placeholder.`,
        blockIds: [],
      },
      ...s.warnings.map((warning) => ({ id: `conf_${s.id}_${generateBlockId()}`, level: "info" as ConflictLevel, message: warning, blockIds: [] })),
    ];
    days.push({
      dayIndex: trailingDayIndex,
      date: trailingDate,
      destinationId: s.id,
      destinationName: s.name,
      destinationIds: [s.id],
      stopSchedules: [
        {
          destinationId: s.id,
          destinationName: s.name,
          arrivalTime: null,
          visitStartTime: null,
          visitEndTime: null,
          departureTime: null,
          departureDate: null,
          overnight: s.overnight,
          nights: s.nights,
          visitMinutes: s.visitMinutes,
          visitMinutesIsEstimate: s.visitMinutesIsEstimate,
          status: s.status,
          warnings: s.warnings,
        },
      ],
      blocks: withFreshFreeTime(blocks, trailingDate),
      conflicts,
    });
    trailingDayIndex++;
  }

  if (days.length === 0) return { status: "not_generated", generatedAt: null, days: [] };

  const returnJourney: ItineraryReturnJourney = {
    fromDestinationId: schedule.returnJourney.fromStopId,
    distanceKm: schedule.returnJourney.travel.distanceKm,
    durationMin: schedule.returnJourney.travel.durationMin,
    travelAvailable: schedule.returnJourney.travel.available,
    departureTime: schedule.returnJourney.departureTime,
    departureDate: schedule.returnJourney.departureDate,
    arrivalTime: schedule.returnJourney.arrivalTime,
    arrivalDate: schedule.returnJourney.arrivalDate,
    withinDeadline: schedule.returnJourney.withinDeadline,
    withinTripDates: schedule.returnJourney.withinTripDates,
  };

  return {
    status: "draft",
    generatedAt: new Date().toISOString(),
    days,
    returnJourney,
    scheduleWarnings: schedule.warnings,
    feasible: schedule.feasible,
  };
}

export function itineraryHasBlockingErrors(draft: ItineraryDraft) {
  return draft.days.some((d) => d.conflicts.some((c) => c.level === "error"));
}

export function dayPlannedMinutes(day: ItineraryDay) {
  const timed = timedSorted(day.blocks);
  if (timed.length === 0) return 0;
  const start = toMinutes(timed[0].startTime);
  const end = Math.max(...timed.map((b) => toMinutes(b.endTime)));
  return Math.max(0, end - start);
}

export function dayTotalCost(day: ItineraryDay) {
  return day.blocks.reduce((sum, b) => sum + (b.price ?? 0), 0);
}

export function itineraryTotalCost(draft: ItineraryDraft) {
  return draft.days.reduce((sum, d) => sum + dayTotalCost(d), 0);
}

export { toMinutes, fromMinutes };
