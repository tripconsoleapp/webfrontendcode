/**
 * Private-Operators vehicle-CATEGORY recommendation — decides which
 * entries from VEHICLE_TYPES to surface by default on the "Choose a
 * vehicle type" screen (components/trips/transport/vehicle-type-select.tsx),
 * based on the trip's passenger count and each category's actual available
 * seating capacity in VEHICLE_LISTINGS. Never invents a capacity or
 * hardcodes a passenger-count threshold — every number here is derived
 * from the existing catalog data, the same convention lib/transport-
 * eligibility.ts already established for the KSRTC threshold.
 *
 * Deliberately separate from (and never imported by):
 *  - components/trips/transport/vehicle-results.tsx, which already does
 *    its own correct per-LISTING fit check ("Fits your group" badge) —
 *    untouched here.
 *  - components/trips/transport/vehicle-combine.tsx, which must keep
 *    showing every listing regardless of passenger count so the existing
 *    manual multi-vehicle combination flow keeps working exactly as
 *    before — untouched here.
 *  - KSRTC selection, which has its own eligibility rule in
 *    lib/transport-eligibility.ts — untouched here.
 *
 * This module only filters the up-front category recommendation list; it
 * never mutates or re-exports VEHICLE_TYPES/VEHICLE_LISTINGS themselves.
 */
import { VEHICLE_TYPES, VEHICLE_LISTINGS, type VehicleType } from "./mock-vehicle-catalog";

interface CategoryCapacity {
  type: VehicleType;
  /** Largest seating capacity any private-operator listing in this
   *  category actually offers — not the category's advertised
   *  capacityRange string, which can be wider than what's really in
   *  inventory (e.g. "Car: 4-7 seats" while every listed car seats 4). */
  maxCapacity: number;
}

function privateCategoriesByCapacity(): CategoryCapacity[] {
  return VEHICLE_TYPES.map((type) => {
    const capacities = VEHICLE_LISTINGS.filter(
      (v) => v.source === "private" && v.typeId === type.id
    ).map((v) => v.capacity);
    return { type, maxCapacity: capacities.length > 0 ? Math.max(...capacities) : 0 };
  })
    .filter((c) => c.maxCapacity > 0) // only categories an operator actually offers
    .sort((a, b) => a.maxCapacity - b.maxCapacity);
}

/**
 * Returns the vehicle types to recommend for a given passenger count,
 * in VEHICLE_TYPES' original display order.
 *
 * - If at least one category can seat the whole group in a single
 *   vehicle, returns the smallest such category plus the next one up —
 *   so the organizer always has a real choice (e.g. Car vs Tempo
 *   Traveller for a small group) instead of being forced into the bare
 *   minimum — and hides everything larger than that.
 * - If no category's largest available vehicle can seat the whole group
 *   alone, returns every category unfiltered. This is exactly the point
 *   where the existing "pick one, then combine" flow takes over
 *   (vehicle-results.tsx -> capacity-mismatch.tsx -> vehicle-combine.tsx),
 *   so every category must stay selectable exactly as it was before this
 *   filter existed — large-group combination behaviour is unchanged.
 * - An unknown/not-yet-loaded passenger count (0 or not finite) also
 *   returns every category unfiltered, matching the page's pre-filter
 *   behaviour while trip context is still loading.
 */
export function getRecommendedVehicleTypes(passengerCount: number): VehicleType[] {
  const ranked = privateCategoriesByCapacity();
  if (!Number.isFinite(passengerCount) || passengerCount <= 0 || ranked.length === 0) {
    return VEHICLE_TYPES;
  }

  const firstFitIndex = ranked.findIndex((c) => c.maxCapacity >= passengerCount);
  if (firstFitIndex === -1) {
    return VEHICLE_TYPES;
  }

  const recommendedIds = new Set(
    ranked.slice(firstFitIndex, firstFitIndex + 2).map((c) => c.type.id)
  );
  return VEHICLE_TYPES.filter((t) => recommendedIds.has(t.id));
}
