/**
 * Minimal derived itinerary for the /plan module.
 *
 * There is no real scheduling engine in /plan (unlike the legacy
 * /trips/create flow's lib/itinerary.ts, which is a different data model
 * entirely and not reusable here without a much larger rewrite). This
 * file derives a simple, honest day-by-day grouping directly from the
 * trip draft's cart + dates, using the existing route estimates
 * (lib/plan/route.ts) — not a second distance/time algorithm.
 *
 * It exists to give lib/plan/services.ts and lib/plan/estimate.ts the one
 * thing they both need: for each night of the trip, what TYPE of night is
 * it (does it need a hotel room, an overnight vehicle halt, or nothing),
 * and which destination ("area") is it in. See deriveItinerary()'s doc
 * comment below for the exact, deliberately simple rules this uses — they
 * are a heuristic grouping, not a confirmed day-by-day schedule, and nothing
 * here ever claims to be one.
 */

import { getPlaces } from "./data";
import {
  legsFor,
  orderPlacesNearestNeighbor,
  type OrderedLeg,
} from "./route";
import type { ManualItinerary, NightType, Place, TripDraft } from "./types";

export type { NightType } from "./types";

/** Hours of touring (visiting + driving) assumed to fit in one day — mirrors
 *  lib/plan/route.ts's own HOURS_PER_DAY constant (not exported there, so
 *  deliberately duplicated here, matching this codebase's established
 *  convention of small duplicated constants over cross-file coupling). */
const HOURS_PER_DAY = 9;

/** A leg this long or longer means the group travels through the night
 *  rather than stopping — so the night is classed "overnight" (vehicle
 *  halt) rather than "stay" (hotel room). A heuristic threshold, not a
 *  verified operational rule. */
const OVERNIGHT_LEG_HOURS = 8;

export interface ItineraryDay {
  dayIndex: number;
  /** Calendar date, when draft.startDate is known — otherwise null, and
   *  the UI must show "Day N" rather than inventing one. */
  date: string | null;
  places: Place[];
}

export interface ItineraryNight {
  /** Night `nightIndex` falls between day[nightIndex] and day[nightIndex+1]
   *  — check-in is day[nightIndex]'s date, check-out is day[nightIndex+1]'s. */
  nightIndex: number;
  type: NightType;
  areaDestinationId: string | null;
}

export interface DerivedItinerary {
  days: ItineraryDay[];
  nights: ItineraryNight[];
  legs: OrderedLeg[];
  totalKm: number;
  warnings: string[];
}

export function addDaysIso(iso: string, days: number): string {
  // Stays in local time throughout — toISOString() would convert to UTC
  // and silently shift the date by a day in timezones ahead of UTC
  // (e.g. IST), since local midnight is the previous day in UTC.
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Groups the cart's ordered places into `totalDays` days by accumulating
 * visit + drive hours against HOURS_PER_DAY, same cadence as the cart
 * page's own day estimate (lib/plan/route.ts's daysNeeded). Never drops a
 * place: if every day fills up before all places are placed, the
 * remainder goes on the last day and a warning is added — the opposite of
 * silently losing something.
 */
function bucketPlacesIntoDays(ordered: Place[], legs: OrderedLeg[], totalDays: number): { buckets: Place[][]; warnings: string[] } {
  const warnings: string[] = [];
  const buckets: Place[][] = Array.from({ length: totalDays }, () => []);
  let dayIndex = 0;
  let hoursUsedToday = 0;

  for (let i = 0; i < ordered.length; i++) {
    const place = ordered[i];
    const travelHours = i > 0 ? legs[i - 1].driveHours : 0;
    const cost = place.visitHours + travelHours;

    if (
      dayIndex < totalDays - 1 &&
      buckets[dayIndex].length > 0 &&
      hoursUsedToday + cost > HOURS_PER_DAY
    ) {
      dayIndex += 1;
      hoursUsedToday = 0;
    }

    buckets[dayIndex].push(place);
    hoursUsedToday += cost;
  }

  if (dayIndex >= totalDays && ordered.length > 0) {
    warnings.push("More days may be needed to comfortably fit everything in — the last day is packed.");
  }
  if (dayIndex < totalDays - 1) {
    warnings.push("There are more days chosen than the places need — the extra days are shown as free/home days.");
  }

  return { buckets, warnings };
}

/**
 * Derives a day-by-day plan from the draft's cart and dates. Returns null
 * when there's nothing to plan (empty cart). See the file header comment
 * for why this exists and how limited it deliberately is.
 */
export function deriveItinerary(draft: TripDraft): DerivedItinerary | null {
  const places = getPlaces(draft.cart);
  if (places.length === 0) return null;

  const ordered = orderPlacesNearestNeighbor(places, null);
  const legs = legsFor(ordered);
  const totalDays = Math.max(1, draft.roughDays ?? 1);

  const { buckets, warnings } = bucketPlacesIntoDays(ordered, legs, totalDays);

  const days: ItineraryDay[] = buckets.map((bucketPlaces, dayIndex) => ({
    dayIndex,
    date: draft.startDate ? addDaysIso(draft.startDate, dayIndex) : null,
    places: bucketPlaces,
  }));

  // Night i sits between day i and day i+1. A single-day trip has no
  // nights away from home at all.
  const nights: ItineraryNight[] = [];
  for (let i = 0; i < days.length - 1; i++) {
    const day = days[i];
    if (day.places.length === 0) {
      // An empty day (one of the "extra days" above) — nothing to stay
      // for, and nothing to drive through either.
      nights.push({ nightIndex: i, type: "home", areaDestinationId: null });
      continue;
    }

    const lastPlace = day.places[day.places.length - 1];
    // The leg connecting this day's last place to tomorrow's first place,
    // if tomorrow has one — only relevant for the overnight-leg check.
    const lastPlaceGlobalIndex = ordered.findIndex((p) => p.id === lastPlace.id && p === lastPlace);
    const connectingLeg = lastPlaceGlobalIndex >= 0 ? legs[lastPlaceGlobalIndex] : undefined;

    const type: NightType = connectingLeg && connectingLeg.driveHours >= OVERNIGHT_LEG_HOURS ? "overnight" : "stay";
    nights.push({ nightIndex: i, type, areaDestinationId: lastPlace.destinationId });
  }

  const totalKm = legs.reduce((sum, leg) => sum + leg.distanceKm, 0);

  return { days, nights, legs, totalKm, warnings };
}

// ============================================================
// Editable itinerary (/plan/itinerary) — reconciles the user's manual
// day/order/night-type choices (draft.manualItinerary) against whatever
// changed underneath them (cart edits, a different day count from
// /plan/details), then hands back the exact same DerivedItinerary shape
// deriveItinerary() above produces, so services.ts, estimate.ts, and the
// printable/request/share views can all read it without caring whether
// it came from the auto heuristic or a manual edit.
// ============================================================

/** The day count the itinerary should have right now. draft.roughDays is
 *  already the single source of truth for "how many days" — details-view.tsx
 *  keeps it in sync with the date range whenever dates change, and it's also
 *  what the cart page's chips and the chat planner set directly. Falling
 *  back to the existing manual day count (not the cart heuristic) means an
 *  explicit Add day/Remove day in the editor isn't immediately undone by
 *  reconciliation on the next render. */
function desiredDayCount(draft: TripDraft, existingDayCount: number): number {
  if (draft.roughDays !== null) return Math.max(1, draft.roughDays);
  return Math.max(1, existingDayCount);
}

/**
 * Reconciles draft.manualItinerary against the current cart and desired
 * day count — pure, side-effect-free. Call sites that want to persist the
 * result (the itinerary editor) pass it straight to setManualItinerary();
 * read-only call sites (getEffectiveItinerary below) just use it in place.
 *
 * Rules: places no longer in the cart are dropped; places newly in the
 * cart land in "unscheduled"; the day count only ever changes at the END
 * (new empty days appended, or a removed day's places moved to
 * "unscheduled") — manual order and earlier days are never disturbed.
 */
export function getManualItinerary(draft: TripDraft): ManualItinerary {
  const cartSet = new Set(draft.cart);
  const base = draft.manualItinerary ?? seedManualItinerary(draft);

  const seen = new Set<string>();
  let days = base.days.map((day) => ({
    placeIds: day.placeIds.filter((id) => {
      if (!cartSet.has(id)) return false;
      seen.add(id);
      return true;
    }),
  }));
  let unscheduled = base.unscheduled.filter((id) => {
    if (!cartSet.has(id)) return false;
    seen.add(id);
    return true;
  });
  const newlyAdded = draft.cart.filter((id) => !seen.has(id));
  unscheduled = [...unscheduled, ...newlyAdded];

  const desired = desiredDayCount(draft, days.length);
  if (days.length < desired) {
    days = [...days, ...Array.from({ length: desired - days.length }, () => ({ placeIds: [] }))];
  } else if (days.length > desired) {
    const removedDays = days.slice(desired);
    days = days.slice(0, desired);
    unscheduled = [...unscheduled, ...removedDays.flatMap((d) => d.placeIds)];
  }

  const nightCount = Math.max(0, days.length - 1);
  const nightTypeOverrides = Array.from(
    { length: nightCount },
    (_, i) => base.nightTypeOverrides[i] ?? null
  );

  return { days, unscheduled, nightTypeOverrides };
}

/** First-use seed: start from the auto heuristic's grouping so the editor
 *  doesn't open on a blank slate, with nothing yet in "unscheduled". */
function seedManualItinerary(draft: TripDraft): ManualItinerary {
  const auto = deriveItinerary(draft);
  if (!auto) return { days: [], unscheduled: [], nightTypeOverrides: [] };
  return {
    days: auto.days.map((day) => ({ placeIds: day.places.map((p) => p.id) })),
    unscheduled: [],
    nightTypeOverrides: auto.nights.map(() => null),
  };
}

/**
 * The itinerary every non-editor /plan page should read: the user's
 * manual day/order/night-type choices, reconciled against the current
 * cart and day count. Same shape as deriveItinerary() — never both.
 */
export function getEffectiveItinerary(draft: TripDraft): DerivedItinerary | null {
  if (draft.cart.length === 0) return null;

  const manual = getManualItinerary(draft);
  const placeMap = new Map(getPlaces(draft.cart).map((p) => [p.id, p]));

  const days: ItineraryDay[] = manual.days.map((day, dayIndex) => ({
    dayIndex,
    date: draft.startDate ? addDaysIso(draft.startDate, dayIndex) : null,
    places: day.placeIds.map((id) => placeMap.get(id)).filter((p): p is Place => Boolean(p)),
  }));

  // Flattened in day order (Unscheduled excluded) so legsFor() gives the
  // real drive time between consecutive stops, including across days.
  const flattened = days.flatMap((d) => d.places);
  const legs = legsFor(flattened);
  const dayStartIndex: number[] = [];
  let running = 0;
  for (const day of days) {
    dayStartIndex.push(running);
    running += day.places.length;
  }

  const nights: ItineraryNight[] = [];
  for (let i = 0; i < days.length - 1; i++) {
    const day = days[i];
    const override = manual.nightTypeOverrides[i];

    if (day.places.length === 0) {
      nights.push({ nightIndex: i, type: override ?? "home", areaDestinationId: null });
      continue;
    }

    const lastPlace = day.places[day.places.length - 1];
    const lastGlobalIndex = dayStartIndex[i] + day.places.length - 1;
    const connectingLeg = legs[lastGlobalIndex];
    const autoType: NightType = connectingLeg && connectingLeg.driveHours >= OVERNIGHT_LEG_HOURS ? "overnight" : "stay";

    nights.push({ nightIndex: i, type: override ?? autoType, areaDestinationId: lastPlace.destinationId });
  }

  const totalKm = legs.reduce((sum, leg) => sum + leg.distanceKm, 0);
  const warnings: string[] = [];
  if (manual.unscheduled.length > 0) {
    warnings.push(`${manual.unscheduled.length} ${manual.unscheduled.length === 1 ? "place isn't" : "places aren't"} scheduled to a day yet.`);
  }
  if (days.some((d) => d.places.length === 0)) {
    warnings.push("Some days are still empty.");
  }

  return { days, nights, legs, totalKm, warnings };
}

/** Day headers in the editor show visit + drive hours against the daily
 *  driving cap (lib/plan/route.ts's dailyDrivingCapHours). Drive hours only
 *  count legs BETWEEN this day's own places, not the leg leaving to the
 *  next day — that cost belongs to the night, not the day. */
export function dayLoadHours(day: ItineraryDay, legs: OrderedLeg[], dayStartIndex: number): { visitHours: number; driveHours: number } {
  const visitHours = day.places.reduce((sum, p) => sum + p.visitHours, 0);
  let driveHours = 0;
  for (let i = 0; i < day.places.length - 1; i++) {
    driveHours += legs[dayStartIndex + i]?.driveHours ?? 0;
  }
  return { visitHours, driveHours };
}
