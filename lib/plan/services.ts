/**
 * Services logic (Stay / Vehicle / Meals & Activities) for /plan/services
 * and /plan/estimate. Pure functions over the draft + seed data — no
 * component imports a browser API from here, so it works the same way
 * server- or client-side (e.g. on the read-only /plan/shared page).
 */

import { ACTIVITIES, MEAL_RATES, STAYS, VEHICLES } from "./data";
import type { DerivedItinerary } from "./itinerary";
import type {
  BudgetBasis,
  DayMealPlan,
  GroupComposition,
  MealTier,
  RoomCounts,
  RoomPlan,
  SharingSize,
  Stay,
  TripType,
  Vehicle,
  VehicleSelection,
} from "./types";

// ---------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------

const SHARING_BY_TRIP_TYPE: Record<TripType, SharingSize> = {
  school: "quad",
  college: "triple",
  corporate: "double",
  family: "double",
  // Not specified by name — pilgrimage groups are usually mixed
  // family/community travel, so triple is a reasonable middle default,
  // not a verified policy.
  pilgrimage: "triple",
};

export function defaultSharingForTripType(tripType: TripType | null): SharingSize {
  return tripType ? SHARING_BY_TRIP_TYPE[tripType] : "double";
}

export const SHARING_CAPACITY: Record<SharingSize, number> = { double: 2, triple: 3, quad: 4 };

/** Staff always get double rooms regardless of the chosen sharing size —
 *  see lib/plan/types.ts's RoomPlan doc comment. */
export function computeRoomCounts(group: GroupComposition, sharing: SharingSize): RoomCounts {
  const share = SHARING_CAPACITY[sharing];
  const boysRooms = group.boys > 0 ? Math.ceil(group.boys / share) : 0;
  const girlsRooms = group.girls > 0 ? Math.ceil(group.girls / share) : 0;
  const staffRooms = group.staff > 0 ? Math.ceil(group.staff / 2) : 0;
  return { boysRooms, girlsRooms, staffRooms };
}

export function defaultRoomPlan(tripType: TripType | null): RoomPlan {
  return { sharing: defaultSharingForTripType(tripType), extraBeds: 0 };
}

export function maxExtraBeds(group: GroupComposition, roomPlan: RoomPlan, stay: Stay): number {
  const { boysRooms, girlsRooms, staffRooms } = computeRoomCounts(group, roomPlan.sharing);
  return (boysRooms + girlsRooms + staffRooms) * stay.maxExtraBedsPerRoom;
}

/** One night's room cost: boys/girls rooms at the chosen sharing rate,
 *  staff rooms always at the double rate, plus extra beds. Room counts
 *  are always derived live from `group` — see RoomPlan's doc comment in
 *  lib/plan/types.ts for why they're never persisted alongside it. */
export function stayNightCost(stay: Stay, roomPlan: RoomPlan, group: GroupComposition): number {
  const { boysRooms, girlsRooms, staffRooms } = computeRoomCounts(group, roomPlan.sharing);
  const sharingRate = stay.roomRates[roomPlan.sharing];
  const doubleRate = stay.roomRates.double;
  return boysRooms * sharingRate + girlsRooms * sharingRate + staffRooms * doubleRate + roomPlan.extraBeds * stay.extraBedRate;
}

/** "Arriving early" estimate line — half of one room at the chosen
 *  sharing rate, for a single freshen-up room (never per boys/girls
 *  room — see the Phase-3 brief's exact wording). */
export function earlyArrivalEstimate(stay: Stay, roomPlan: RoomPlan): number {
  return Math.round(stay.roomRates[roomPlan.sharing] * 0.5);
}

export interface BudgetFilterResult {
  fits: Stay[];
  /** Populated only when `fits` is empty — the closest options by price. */
  nearest: Stay[];
}

/** Filters a destination's stays against a per-room or per-head nightly
 *  budget. When nothing fits, returns the 3 nearest-priced options instead
 *  so the screen never shows a true dead end. */
export function filterStaysByBudget(
  stays: Stay[],
  roomPlan: RoomPlan,
  group: GroupComposition,
  budgetPerHead: number | null,
  budgetBasis: BudgetBasis
): BudgetFilterResult {
  if (budgetPerHead === null || stays.length === 0) return { fits: stays, nearest: [] };

  const priced = stays.map((stay) => {
    const nightCost = stayNightCost(stay, roomPlan, group);
    const perRoomNight = stay.roomRates[roomPlan.sharing];
    const effective = budgetBasis === "perRoomNight" ? perRoomNight : group.total > 0 ? nightCost / group.total : nightCost;
    return { stay, effective };
  });

  const fits = priced.filter((p) => p.effective <= budgetPerHead).map((p) => p.stay);
  if (fits.length > 0) return { fits, nearest: [] };

  const nearest = [...priced].sort((a, b) => a.effective - b.effective).slice(0, 3).map((p) => p.stay);
  return { fits: [], nearest };
}

export function staysInDestination(destinationId: string): Stay[] {
  return STAYS.filter((s) => s.destinationId === destinationId);
}

/** Destinations where large buses are commonly restricted on ghat/hill
 *  roads — a seed-data-level guess (see vehicles.json's fieldNote), not a
 *  verified per-route rule. */
export const HILL_DESTINATION_IDS = ["munnar", "wayanad"];

// ---------------------------------------------------------------------
// Vehicles
// ---------------------------------------------------------------------

export function vehicleCost(vehicle: Vehicle, totalKm: number, tripDays: number, haltNights: number): number {
  const billedKm = Math.max(totalKm, vehicle.minKmPerDay * tripDays);
  const distanceCost = billedKm * vehicle.ratePerKm;
  const driverCost = vehicle.driverBattaPerDay * tripDays;
  const haltCost = vehicle.nightHaltCharge * haltNights;
  const tollCost = (vehicle.tollPer100Km * totalKm) / 100;
  return distanceCost + driverCost + haltCost + tollCost;
}

export interface VehiclePlanCost {
  selections: VehicleSelection[];
  totalSeats: number;
  totalCost: number;
}

function vehiclePlanCost(selections: VehicleSelection[], totalKm: number, tripDays: number, haltNights: number): VehiclePlanCost {
  let totalSeats = 0;
  let totalCost = 0;
  for (const sel of selections) {
    const vehicle = VEHICLES.find((v) => v.id === sel.vehicleId);
    if (!vehicle || sel.count <= 0) continue;
    totalSeats += vehicle.seats * sel.count;
    totalCost += vehicleCost(vehicle, totalKm, tripDays, haltNights) * sel.count;
  }
  return { selections: selections.filter((s) => s.count > 0), totalSeats, totalCost };
}

/**
 * Finds the cheapest combination of vehicle categories whose combined
 * seats cover `groupTotal`, by brute-force search over small counts (0-3)
 * of each of the 5 categories — real cost (km/days/halts all included),
 * not just a capacity heuristic. With only 5 categories this is a few
 * hundred combinations, trivial to compute.
 */
export function suggestVehiclePlan(groupTotal: number, totalKm: number, tripDays: number, haltNights: number): VehiclePlanCost {
  if (groupTotal <= 0) return { selections: [], totalSeats: 0, totalCost: 0 };

  const MAX_PER_CATEGORY = 3;
  let best: VehiclePlanCost | null = null;

  function search(index: number, current: VehicleSelection[]) {
    if (index === VEHICLES.length) {
      const plan = vehiclePlanCost(current, totalKm, tripDays, haltNights);
      if (plan.totalSeats >= groupTotal && (!best || plan.totalCost < best.totalCost)) {
        best = plan;
      }
      return;
    }
    for (let count = 0; count <= MAX_PER_CATEGORY; count++) {
      search(index + 1, [...current, { vehicleId: VEHICLES[index].id, count }]);
    }
  }

  search(0, []);

  // Nothing found within the small search cap (an unusually large group) —
  // fall back to repeating the largest single category enough times.
  if (!best) {
    const largest = [...VEHICLES].sort((a, b) => b.seats - a.seats)[0];
    const count = Math.ceil(groupTotal / largest.seats);
    best = vehiclePlanCost([{ vehicleId: largest.id, count }], totalKm, tripDays, haltNights);
  }

  return best;
}

export function describeVehicleWarnings(
  selections: VehicleSelection[],
  groupTotal: number,
  extraSeatsArranged: boolean,
  largeBusDestinationNames: string[]
): string[] {
  const warnings: string[] = [];
  const totalSeats = selections.reduce((sum, sel) => {
    const vehicle = VEHICLES.find((v) => v.id === sel.vehicleId);
    return sum + (vehicle ? vehicle.seats * sel.count : 0);
  }, 0);

  if (totalSeats < groupTotal && !extraSeatsArranged) {
    warnings.push(`Selected seats (${totalSeats}) are fewer than the group (${groupTotal}).`);
  }

  const hasLargeBus = selections.some((sel) => {
    const vehicle = VEHICLES.find((v) => v.id === sel.vehicleId);
    return vehicle?.largeBusRestricted && sel.count > 0;
  });
  if (hasLargeBus && largeBusDestinationNames.length > 0) {
    warnings.push(`Large buses may be restricted on the road to ${largeBusDestinationNames.join(", ")} — confirm before booking.`);
  }

  return warnings;
}

// ---------------------------------------------------------------------
// Meals
// ---------------------------------------------------------------------

function mealMidpoint(mealType: keyof typeof MEAL_RATES, tier: MealTier): number {
  const range = MEAL_RATES[mealType][tier];
  return (range.min + range.max) / 2;
}

export function dayMealCost(day: DayMealPlan, groupTotal: number): number {
  let perHead = 0;
  if (day.breakfast) perHead += mealMidpoint("breakfast", day.tier);
  if (day.lunch) perHead += mealMidpoint("lunch", day.tier);
  if (day.dinner) perHead += mealMidpoint("dinner", day.tier);
  return perHead * groupTotal;
}

export function mealsCost(days: DayMealPlan[], groupTotal: number): number {
  return days.reduce((sum, day) => sum + dayMealCost(day, groupTotal), 0);
}

export function defaultDayMealPlan(dayIndex: number): DayMealPlan {
  return { dayIndex, breakfast: false, lunch: true, dinner: false, tier: "budget" };
}

// ---------------------------------------------------------------------
// Activities
// ---------------------------------------------------------------------

export function activitiesCost(activityIds: string[], groupTotal: number): number {
  return activityIds.reduce((sum, id) => {
    const activity = ACTIVITIES.find((a) => a.id === id);
    return sum + (activity ? activity.perHeadPrice * groupTotal : 0);
  }, 0);
}

// ---------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------

/** Nights that actually need a hotel room — "overnight" and "home" nights
 *  don't (see lib/plan/itinerary.ts's NightType doc comment). */
export function stayNightsOf(itinerary: DerivedItinerary) {
  return itinerary.nights.filter((n) => n.type === "stay");
}

/** Nights a vehicle incurs a halt charge for — both "stay" nights (the
 *  vehicle also waits overnight) and "overnight" nights (travelling
 *  through the night) per the brief's exact wording. */
export function vehicleHaltNightsOf(itinerary: DerivedItinerary) {
  return itinerary.nights.filter((n) => n.type === "stay" || n.type === "overnight");
}
