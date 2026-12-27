import {
  DestinationStopSummary,
  GuestMealResponse,
  MealInstance,
  MealMenuSelection,
  MealType,
} from "./listing-draft";
// Type-only: lib/hotel-stays.ts transitively imports from lib/itinerary.ts,
// which imports MEAL_LABELS from this file — a `import type` here is
// erased at compile time, so it never creates a runtime circular require.
import type { HotelStaySchedule } from "./hotel-stays";

// Parses/formats in explicit LOCAL midnight, never UTC — same convention
// (and the same DST-safety reasoning) as lib/hotel-stays.ts's own `addDays`
// and lib/itinerary.ts's `addDaysIso`. Kept as its own private copy rather
// than a shared import, matching how those two files already each keep
// their own copy instead of factoring one out.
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

export const MEAL_TYPES: MealType[] = ["breakfast", "lunch", "dinner"];
export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
};

export interface TripDay {
  dayIndex: number;
  destinationId: string;
  destinationName: string;
}

/** The stops whose days get meals: the overnight ones. A route with only day
 *  visits (a one-day trip) still has one day to eat on, so its first stop
 *  stands in for that day. Everything that numbers or dates meal days starts
 *  from this, so "Day 1" means the same day everywhere. */
export function mealDayStops(allStops: DestinationStopSummary[]): DestinationStopSummary[] {
  const overnight = allStops.filter((s) => s.nights > 0);
  if (overnight.length > 0) return overnight;
  return allStops.slice(0, 1).map((s) => ({ ...s, nights: 1 }));
}

/** Expands the real overnight stops into one entry per day — a 2-night stop
 *  at Munnar becomes Day 1 and Day 2, both "Munnar". Never invents days
 *  beyond what the actual route calls for. */
export function computeTripDays(stops: DestinationStopSummary[]): TripDay[] {
  const days: TripDay[] = [];
  let dayIndex = 1;
  for (const stop of stops) {
    for (let n = 0; n < stop.nights; n++) {
      days.push({ dayIndex, destinationId: stop.id, destinationName: stop.name });
      dayIndex++;
    }
  }
  return days;
}

/** One day's real-world schedule info, keyed by `dayIndex` — the engine-
 *  backed replacement for `computeTripDays`'s naive sequential dates.
 *  Phase 2e-d: built from the SAME `HotelStaySchedule[]`
 *  `computeHotelStayDates()`/`useHotelSchedule()` already compute for the
 *  Hotel/Activities screens — never a second independent engine call, and
 *  never a persisted field on `MealInstance`. `date` is null only when the
 *  schedule has no entry at all for this destination (e.g. a transient gap
 *  between the trip's stop list changing and the hook's schedule catching
 *  up) — callers must treat that as "unknown", never invent a date. */
export interface MealDaySchedule {
  dayIndex: number;
  destinationId: string;
  destinationName: string;
  date: string | null;
  estimated: boolean;
  warnings: string[];
}

/** Expands `stops` into one `MealDaySchedule` entry per day — same nights-
 *  per-stop walk as `computeTripDays`, just anchored on each stop's real
 *  `HotelStaySchedule.checkIn` (plus the night offset within that stop)
 *  instead of a naive cursor. Looks destinations up by id, never by date,
 *  so two destinations that happen to land on the same calendar day never
 *  get confused with each other (the same direction-of-lookup fix Phase
 *  2e-b applied to `generateItinerary()`'s own meal placement). */
export function buildMealDaySchedule(
  stops: DestinationStopSummary[],
  scheduled: HotelStaySchedule[]
): MealDaySchedule[] {
  const scheduledById = new Map(scheduled.map((s) => [s.destinationId, s]));
  const days: MealDaySchedule[] = [];
  let dayIndex = 1;
  for (const stop of stops) {
    const match = scheduledById.get(stop.id);
    for (let n = 0; n < stop.nights; n++) {
      days.push({
        dayIndex,
        destinationId: stop.id,
        destinationName: stop.name,
        date: match ? addDaysIso(match.checkIn, n) : null,
        estimated: match ? match.estimated : true,
        warnings: match ? match.warnings : [],
      });
      dayIndex++;
    }
  }
  return days;
}

export type MealConflictKind = "destination_mismatch" | "destination_missing" | "unavailable";

/** Mirrors `lib/hotel-stays.ts`'s `stayScheduleConflict` for meals. Unlike
 *  a booked stay, a confirmed meal has no persisted date to diff against —
 *  only `dayIndex`+`destinationId`. So "the date for this same destination
 *  shifted" can never be honestly reported here (there's nothing stored to
 *  compare it to); only a genuine identity break can be: the `dayIndex`
 *  this meal was confirmed for no longer belongs to the same destination,
 *  or no longer exists at all, or the engine simply can't place that
 *  destination right now. */
export interface MealScheduleConflict {
  kind: MealConflictKind;
  scheduledDate: string | null;
  scheduledDestinationId: string | null;
  scheduledDestinationName: string | null;
  estimated: boolean;
}

/** Pure — never reads or writes anything beyond its two arguments, never
 *  mutates `meal`. Returns null for any non-confirmed meal (no conflict is
 *  ever reported for pending/restaurant_selected/planning/skipped) and for
 *  a confirmed meal whose day still resolves to the same destination. */
export function mealScheduleConflict(
  meal: MealInstance,
  daySchedule: MealDaySchedule[]
): MealScheduleConflict | null {
  if (meal.status !== "confirmed") return null;
  const entry = daySchedule.find((d) => d.dayIndex === meal.dayIndex);
  if (!entry) {
    return { kind: "destination_missing", scheduledDate: null, scheduledDestinationId: null, scheduledDestinationName: null, estimated: false };
  }
  if (entry.destinationId !== meal.destinationId) {
    return {
      kind: "destination_mismatch",
      scheduledDate: entry.date,
      scheduledDestinationId: entry.destinationId,
      scheduledDestinationName: entry.destinationName,
      estimated: entry.estimated,
    };
  }
  if (entry.date === null) {
    return {
      kind: "unavailable",
      scheduledDate: null,
      scheduledDestinationId: entry.destinationId,
      scheduledDestinationName: entry.destinationName,
      estimated: entry.estimated,
    };
  }
  return null;
}

/** Everything a meal screen needs to display about one meal relative to
 *  the current engine-backed schedule — mirrors `describeStaySchedule`.
 *  Purely a read: never written anywhere, safe to call every render.
 *  Returns null only when `daySchedule` has nothing at all to say about
 *  this meal (no entry for its day, and it isn't confirmed so there's no
 *  conflict either) — e.g. a brand-new trip whose schedule hasn't loaded. */
export interface MealScheduleMeta {
  estimated: boolean;
  warnings: string[];
  scheduledDate: string | null;
  /** Non-null only for an already-confirmed meal whose identity no longer
   *  matches the current schedule — see `mealScheduleConflict`. Never
   *  implies the meal's own booking should change; display only. */
  conflict: MealScheduleConflict | null;
}

export function describeMealSchedule(meal: MealInstance, daySchedule: MealDaySchedule[]): MealScheduleMeta | null {
  const conflict = mealScheduleConflict(meal, daySchedule);
  const entry = daySchedule.find((d) => d.dayIndex === meal.dayIndex);
  if (!entry) {
    if (!conflict) return null;
    return { estimated: false, warnings: [], scheduledDate: null, conflict };
  }
  return {
    estimated: entry.estimated,
    warnings: entry.warnings,
    scheduledDate: entry.destinationId === meal.destinationId ? entry.date : null,
    conflict,
  };
}

/** Merges the real trip days with whatever meal decisions already exist.
 *  A day that no longer exists drops any non-confirmed meal that was on
 *  it; a new day starts "pending" for all three meal slots. Mirrors the
 *  hotel flow's `reconcileStays`.
 *
 *  Phase 2e-c: a CONFIRMED meal's own record — `dayIndex`, `destinationId`,
 *  `destinationName`, `mealType`, `restaurant`, `planningMode`,
 *  `selections`, `responses`, `shareToken`, `participantCount`, `total`,
 *  `backendId` — is never rewritten by a fresh `days` list, including
 *  `participantCount` (unlike a non-confirmed meal, where it's always
 *  re-synced below). A confirmed booking's own identity can only change
 *  through an explicit action in the restaurant flow itself (re-plan,
 *  cancel), never as a side effect of destinations/nights changing
 *  elsewhere. It stays in the returned list even if its own day no longer
 *  appears in `days` at all — silently dropping a confirmed booking would
 *  be worse than leaving it reachable with a day the organizer no longer
 *  sees elsewhere; any mismatch is surfaced separately (Phase 2e-d), not
 *  resolved by dropping or rewriting it here.
 *
 *  For a non-confirmed meal (pending/skipped/restaurant_selected/planning),
 *  behavior is unchanged from before: it keeps its own status/restaurant/
 *  selections across reroutes, `destinationId`/`destinationName`/
 *  `participantCount` are re-synced to the current day, and it is dropped
 *  if its day no longer exists. */
export function reconcileMeals(
  existingMeals: MealInstance[],
  days: TripDay[],
  participantCount: number
): MealInstance[] {
  const dayKeys = new Set(days.flatMap((day) => MEAL_TYPES.map((mealType) => mealKey(day.dayIndex, mealType))));
  const next: MealInstance[] = [];

  for (const day of days) {
    for (const mealType of MEAL_TYPES) {
      const existing = existingMeals.find(
        (m) => m.dayIndex === day.dayIndex && m.mealType === mealType
      );
      if (existing?.status === "confirmed") {
        next.push(existing);
        continue;
      }
      if (existing) {
        next.push({ ...existing, destinationName: day.destinationName, destinationId: day.destinationId, participantCount });
      } else {
        next.push({
          dayIndex: day.dayIndex,
          destinationId: day.destinationId,
          destinationName: day.destinationName,
          mealType,
          status: "pending",
          restaurant: null,
          planningMode: null,
          selections: [],
          responses: [],
          shareToken: null,
          participantCount,
          total: 0,
        });
      }
    }
  }

  // A confirmed meal whose own day no longer exists in `days` at all —
  // untouched by the loop above since it never iterates that dayIndex.
  for (const meal of existingMeals) {
    if (meal.status === "confirmed" && !dayKeys.has(mealKey(meal.dayIndex, meal.mealType))) {
      next.push(meal);
    }
  }

  return next;
}

export function mealKey(dayIndex: number, mealType: MealType) {
  return `${dayIndex}-${mealType}`;
}

export function parseMealKey(key: string): { dayIndex: number; mealType: MealType } {
  const [dayPart, mealPart] = key.split("-");
  return { dayIndex: Number(dayPart), mealType: mealPart as MealType };
}

export function selectionsTotal(selections: MealMenuSelection[]) {
  return selections.reduce((sum, s) => sum + s.price * s.quantity, 0);
}

/** Turns individual guest responses into the same `selections` shape a
 *  manual plan produces — one line per distinct dish, quantity = how many
 *  guests chose it. Keeps both planning modes producing the same order
 *  object, as required by the spec. */
export function aggregateResponses(responses: GuestMealResponse[]): MealMenuSelection[] {
  const map = new Map<string, MealMenuSelection>();
  for (const r of responses) {
    const addLine = (itemId: string, itemName: string, price: number) => {
      const existing = map.get(itemId);
      if (existing) existing.quantity += 1;
      else map.set(itemId, { itemId, itemName, price, quantity: 1 });
    };
    addLine(r.mainItemId, r.mainItemName, r.mainPrice);
    if (r.extraItemId && r.extraItemName && r.extraPrice !== undefined) {
      addLine(r.extraItemId, r.extraItemName, r.extraPrice);
    }
  }
  return Array.from(map.values());
}

export function mealCounts(meals: MealInstance[]) {
  return {
    confirmed: meals.filter((m) => m.status === "confirmed").length,
    skipped: meals.filter((m) => m.status === "skipped").length,
    remaining: meals.filter((m) => m.status !== "confirmed" && m.status !== "skipped").length,
    total: meals.length,
  };
}

export function mealPlanTotal(meals: MealInstance[]) {
  return meals.reduce((sum, m) => sum + (m.status === "confirmed" ? m.total : 0), 0);
}

export function fitsGroup(capacity: number, participantCount: number) {
  return capacity >= participantCount;
}

export function generateToken() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function generateGuestId() {
  return `g_${Math.random().toString(36).slice(2, 10)}`;
}

// ---------------------------------------------------------------------
// Guest share layer — localStorage, not sessionStorage, because a guest
// opening the link is a different browser tab (possibly a different
// device on the same machine). sessionStorage is per-tab and would never
// be visible to that tab; localStorage is shared across tabs of the same
// origin, so this actually works today. True cross-device sharing (a
// guest on their own phone) would need a real backend — out of scope for
// this project's client-only persistence model.
// ---------------------------------------------------------------------

const SHARE_PREFIX = "tripconsole:meal-share:";
const RESPONSES_PREFIX = "tripconsole:meal-responses:";

export interface SharedMealMenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  diet: "veg" | "non-veg" | "vegan" | "jain";
}

export interface SharedMealCategory {
  id: string;
  name: string;
  items: SharedMealMenuItem[];
}

export interface SharedMealSnapshot {
  token: string;
  tripName: string;
  destinationName: string;
  dayIndex: number;
  mealType: MealType;
  restaurantName: string;
  participantCount: number;
  categories: SharedMealCategory[];
}

export function saveSharedMeal(snapshot: SharedMealSnapshot) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SHARE_PREFIX + snapshot.token, JSON.stringify(snapshot));
  } catch {
    // localStorage unavailable — the share link simply won't resolve.
  }
}

export function getSharedMeal(token: string): SharedMealSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SHARE_PREFIX + token);
    return raw ? (JSON.parse(raw) as SharedMealSnapshot) : null;
  } catch {
    return null;
  }
}

export function getGuestResponses(token: string): GuestMealResponse[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RESPONSES_PREFIX + token);
    return raw ? (JSON.parse(raw) as GuestMealResponse[]) : [];
  } catch {
    return [];
  }
}

export function addGuestResponse(token: string, response: GuestMealResponse) {
  if (typeof window === "undefined") return;
  try {
    const current = getGuestResponses(token).filter((r) => r.guestName !== response.guestName);
    window.localStorage.setItem(RESPONSES_PREFIX + token, JSON.stringify([...current, response]));
  } catch {
    // localStorage unavailable — response just won't be recorded.
  }
}
