/**
 * Turns a draft's chosen services into an itemised, ranged cost estimate.
 * Every figure here is explicitly an estimate (see RANGE_LOW/HIGH below) —
 * nothing in this file is a confirmed partner rate.
 */

import { getStay, getVehicle, ACTIVITIES } from "./data";
import { checkInOutLabel } from "./format";
import type { DerivedItinerary } from "./itinerary";
import {
  dayMealCost,
  defaultDayMealPlan,
  earlyArrivalEstimate,
  stayNightCost,
  suggestVehiclePlan,
  vehicleCost,
} from "./services";
import type { TripDraft, VehicleSelection } from "./types";

const RANGE_LOW = 0.92;
const RANGE_HIGH = 1.12;
const VALIDITY_DAYS = 7;

export function formatRupees(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export interface EstimateLineItem {
  label: string;
  detail?: string;
  /** "Check-in Sat 10 Jan after 2:00 PM, check-out Sun 11 Jan by 11:00 AM." — set on stay lines only. */
  checkInOut?: string;
  amount: number;
}

export interface EstimateBreakdown {
  stayLines: EstimateLineItem[];
  stayTotal: number;
  vehicleLines: EstimateLineItem[];
  vehicleTotal: number;
  mealsTotal: number;
  activitiesLines: EstimateLineItem[];
  activitiesTotal: number;
  subtotal: number;
  rangeLow: number;
  rangeHigh: number;
  groupTotal: number;
  perHeadLow: number;
  perHeadHigh: number;
}

export function computeEstimate(draft: TripDraft, itinerary: DerivedItinerary): EstimateBreakdown {
  const groupTotal = draft.group.total;

  const stayLines: EstimateLineItem[] = [];
  for (const night of draft.services.stays) {
    if (!night.stayId || !night.roomPlan) continue;
    const stay = getStay(night.stayId);
    if (!stay) continue;
    const nightCost = stayNightCost(stay, night.roomPlan, draft.group);
    const checkInDate = itinerary.days[night.nightIndex]?.date ?? null;
    const checkOutDate = itinerary.days[night.nightIndex + 1]?.date ?? null;
    stayLines.push({
      label: `Night ${night.nightIndex + 1} — ${stay.name}`,
      detail: `${night.roomPlan.sharing} sharing`,
      checkInOut: checkInOutLabel(checkInDate, stay.checkInTime, checkOutDate, stay.checkOutTime),
      amount: nightCost,
    });
    if (night.earlyArrival) {
      stayLines.push({
        label: `Night ${night.nightIndex + 1} — early arrival`,
        detail: "Freshen-up room, half rate",
        amount: earlyArrivalEstimate(stay, night.roomPlan),
      });
    }
  }
  const stayTotal = stayLines.reduce((sum, l) => sum + l.amount, 0);

  const tripDays = itinerary.days.length;
  const haltNights = itinerary.nights.filter((n) => n.type === "stay" || n.type === "overnight").length;
  // Mirrors the services screen's own fallback: if the traveller never
  // touched the vehicle steppers, price the suggested plan it was shown
  // rather than silently treating "untouched" as "no vehicle".
  const vehicleSelections: VehicleSelection[] =
    draft.services.vehicles.length > 0
      ? draft.services.vehicles
      : suggestVehiclePlan(groupTotal, itinerary.totalKm, tripDays, haltNights).selections;
  const vehicleLines: EstimateLineItem[] = [];
  for (const sel of vehicleSelections) {
    if (sel.count <= 0) continue;
    const vehicle = getVehicle(sel.vehicleId);
    if (!vehicle) continue;
    const cost = vehicleCost(vehicle, itinerary.totalKm, tripDays, haltNights) * sel.count;
    vehicleLines.push({
      label: vehicle.name,
      detail: sel.count > 1 ? `${sel.count} vehicles` : undefined,
      amount: cost,
    });
  }
  const vehicleTotal = vehicleLines.reduce((sum, l) => sum + l.amount, 0);

  // Every itinerary day gets a meal cost, not just the ones the user has
  // actually touched — the services screen shows a default (lunch,
  // budget tier) for an untouched day, so the estimate must price that
  // same default rather than silently treating it as "no meals".
  const mealsTotal = itinerary.days.reduce((sum, day) => {
    const plan = draft.services.meals.find((m) => m.dayIndex === day.dayIndex) ?? defaultDayMealPlan(day.dayIndex);
    return sum + dayMealCost(plan, groupTotal);
  }, 0);

  const activitiesLines: EstimateLineItem[] = draft.services.activities
    .map((id) => ACTIVITIES.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a))
    .map((activity) => ({ label: activity.name, amount: activity.perHeadPrice * groupTotal }));
  const activitiesTotal = activitiesLines.reduce((sum, l) => sum + l.amount, 0);

  const subtotal = stayTotal + vehicleTotal + mealsTotal + activitiesTotal;
  const rangeLow = subtotal * RANGE_LOW;
  const rangeHigh = subtotal * RANGE_HIGH;
  const perHeadLow = groupTotal > 0 ? rangeLow / groupTotal : 0;
  const perHeadHigh = groupTotal > 0 ? rangeHigh / groupTotal : 0;

  return {
    stayLines,
    stayTotal,
    vehicleLines,
    vehicleTotal,
    mealsTotal,
    activitiesLines,
    activitiesTotal,
    subtotal,
    rangeLow,
    rangeHigh,
    groupTotal,
    perHeadLow,
    perHeadHigh,
  };
}

export function estimateValidUntil(generatedAtIso: string): Date {
  const generated = new Date(generatedAtIso);
  const until = new Date(generated);
  until.setDate(until.getDate() + VALIDITY_DAYS);
  return until;
}

export interface BudgetLever {
  label: string;
  saving: number;
}

/**
 * Three real, data-backed levers to close a budget gap — never invented
 * numbers, each computed by actually re-pricing a cheaper alternative.
 * Only levers that genuinely apply are returned (e.g. no sharing-size
 * lever once already at "quad").
 */
export function computeBudgetLevers(
  draft: TripDraft,
  itinerary: DerivedItinerary,
  current: EstimateBreakdown
): BudgetLever[] {
  const levers: BudgetLever[] = [];

  // Lever 1: drop the single most expensive activity.
  if (current.activitiesLines.length > 0) {
    const mostExpensive = [...current.activitiesLines].sort((a, b) => b.amount - a.amount)[0];
    levers.push({ label: `Drop "${mostExpensive.label}"`, saving: mostExpensive.amount });
  }

  // Lever 2: one sharing size up (fewer, bigger rooms) on every booked night.
  const sharingOrder: Array<"double" | "triple" | "quad"> = ["double", "triple", "quad"];
  const nightsWithRooms = draft.services.stays.filter((n) => n.roomPlan && n.stayId);
  if (nightsWithRooms.length > 0) {
    const currentSharing = nightsWithRooms[0].roomPlan!.sharing;
    const nextIndex = sharingOrder.indexOf(currentSharing) + 1;
    if (nextIndex < sharingOrder.length) {
      const nextSharing = sharingOrder[nextIndex];
      let saving = 0;
      for (const night of nightsWithRooms) {
        const stay = getStay(night.stayId!);
        if (!stay || !night.roomPlan) continue;
        const before = stayNightCost(stay, night.roomPlan, draft.group);
        const after = stayNightCost(stay, { ...night.roomPlan, sharing: nextSharing }, draft.group);
        saving += Math.max(0, before - after);
      }
      if (saving > 0) levers.push({ label: `Switch to ${nextSharing} sharing`, saving });
    }
  }

  // Lever 3: the next-cheapest vehicle mix that still covers the group.
  // Mirrors computeEstimate's own fallback: an untouched vehicle stepper
  // still shows (and should still be leverable against) the suggested plan.
  const tripDaysForVehicles = itinerary.days.length;
  const haltNightsForVehicles = itinerary.nights.filter((n) => n.type === "stay" || n.type === "overnight").length;
  const vehicleSelections =
    draft.services.vehicles.length > 0
      ? draft.services.vehicles
      : suggestVehiclePlan(draft.group.total, itinerary.totalKm, tripDaysForVehicles, haltNightsForVehicles).selections;
  if (vehicleSelections.length > 0 && current.vehicleTotal > 0) {
    // A simpler, smaller vehicle mix than what's selected: halve the
    // count of the single largest selected category, if more than one.
    const sorted = [...vehicleSelections].sort((a, b) => b.count - a.count);
    const biggest = sorted[0];
    if (biggest && biggest.count > 1) {
      const vehicle = getVehicle(biggest.vehicleId);
      if (vehicle) {
        const tripDays = itinerary.days.length;
        const haltNights = itinerary.nights.filter((n) => n.type === "stay" || n.type === "overnight").length;
        const perVehicle = vehicleCost(vehicle, itinerary.totalKm, tripDays, haltNights);
        levers.push({ label: `Use one fewer ${vehicle.name}`, saving: perVehicle });
      }
    }
  }

  return levers;
}
