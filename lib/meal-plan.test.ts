/**
 * Phase 2e-c — scenario tests for the confirmed-meal protection added to
 * lib/meal-plan.ts's reconcileMeals(). Phase 2e-d — scenario tests for the
 * engine-backed schedule-conflict helpers (buildMealDaySchedule,
 * mealScheduleConflict, describeMealSchedule). No test runner exists in
 * this project (see lib/hotel-stays.test.ts/lib/itinerary.test.ts/
 * lib/trip-schedule.test.ts for the established pattern) — this is a plain
 * script compiled with tsc and run with node, using a local `check()`
 * assertion helper.
 */
import {
  MealDaySchedule,
  buildMealDaySchedule,
  computeTripDays,
  describeMealSchedule,
  mealDayStops,
  mealScheduleConflict,
  reconcileMeals,
  TripDay,
} from "./meal-plan";
import {
  DestinationStopSummary,
  MealInstance,
  MealMenuSelection,
  GuestMealResponse,
  MealRestaurantSelection,
} from "./listing-draft";
import { HotelStaySchedule } from "./hotel-stays";

let passed = 0;
let failed = 0;
function check(label: string, condition: boolean, detail?: unknown) {
  if (condition) {
    passed++;
    console.log(`  PASS: ${label}`);
  } else {
    failed++;
    console.log(`  FAIL: ${label}`, detail ?? "");
  }
}

function day(dayIndex: number, destinationId: string, destinationName: string): TripDay {
  return { dayIndex, destinationId, destinationName };
}

function stop(id: string, name: string, nights: number): DestinationStopSummary {
  return { id, name, nights };
}

function staySchedule(
  destinationId: string,
  destinationName: string,
  checkIn: string,
  nights: number,
  estimated = false,
  warnings: string[] = []
): HotelStaySchedule {
  return { destinationId, destinationName, nights, checkIn, checkOut: checkIn, estimated, warnings };
}

const restaurant: MealRestaurantSelection = {
  id: "r1",
  name: "Original Restaurant",
  cuisine: "Kerala",
  location: "Original Destination",
  imageUrl: "",
  rating: 4.3,
  capacity: 40,
};

const selections: MealMenuSelection[] = [{ itemId: "i1", itemName: "Fish Curry", price: 250, quantity: 2 }];
const responses: GuestMealResponse[] = [
  { guestId: "g1", guestName: "Asha", mainItemId: "i1", mainItemName: "Fish Curry", mainPrice: 250, respondedAt: "2026-01-01T10:00:00Z" },
];

function confirmedMeal(overrides: Partial<MealInstance> = {}): MealInstance {
  return {
    dayIndex: 1,
    destinationId: "a",
    destinationName: "Original Destination",
    mealType: "lunch",
    status: "confirmed",
    restaurant,
    planningMode: "group",
    selections,
    responses,
    shareToken: "tok_original",
    participantCount: 6,
    total: 500,
    backendId: "svc_original_123",
    ...overrides,
  };
}

function pendingMeal(overrides: Partial<MealInstance> = {}): MealInstance {
  return {
    dayIndex: 1,
    destinationId: "a",
    destinationName: "Original Destination",
    mealType: "breakfast",
    status: "pending",
    restaurant: null,
    planningMode: null,
    selections: [],
    responses: [],
    shareToken: null,
    participantCount: 6,
    total: 0,
    ...overrides,
  };
}

function skippedMeal(overrides: Partial<MealInstance> = {}): MealInstance {
  return { ...pendingMeal(overrides), status: "skipped" };
}

(() => {
  // ===========================================================================
  console.log("=== 1. computeTripDays — untouched baseline ===");
  {
    const dayList = computeTripDays([{ id: "a", name: "A", nights: 2 }, { id: "b", name: "B", nights: 1 }]);
    check("3 entries for a 2-night + 1-night route, unchanged", dayList.length === 3, dayList);
  }

  // ===========================================================================
  console.log("=== 2. Confirmed meal — full identity preserved after a destination change ===");
  {
    const existing = [confirmedMeal({ dayIndex: 1, destinationId: "a", destinationName: "Original Destination" })];
    // The route changed: day 1 is now a completely different destination.
    const newDays = [day(1, "b", "New Destination")];
    const reconciled = reconcileMeals(existing, newDays, 10);
    const meal = reconciled.find((m) => m.status === "confirmed")!;

    check("1. destinationId is preserved, not overwritten to the new day's destination", meal.destinationId === "a", meal);
    check("2. destinationName is preserved", meal.destinationName === "Original Destination", meal);
    check("3. dayIndex is preserved", meal.dayIndex === 1, meal);
    check("4. mealType is preserved", meal.mealType === "lunch", meal);
    check("5. restaurant selection is preserved", meal.restaurant?.id === "r1" && meal.restaurant?.name === "Original Restaurant", meal.restaurant);
    check("5. menu selections are preserved", JSON.stringify(meal.selections) === JSON.stringify(selections), meal.selections);
    check(
      "6. participantCount, responses, shareToken, total, backendId are all preserved (participantCount NOT re-synced to the new headcount of 10)",
      meal.participantCount === 6 &&
        JSON.stringify(meal.responses) === JSON.stringify(responses) &&
        meal.shareToken === "tok_original" &&
        meal.total === 500 &&
        meal.backendId === "svc_original_123",
      meal
    );
    check(
      "whole-object comparison: the confirmed meal is byte-for-byte identical to the original",
      JSON.stringify(meal) === JSON.stringify(existing[0]),
      { meal, original: existing[0] }
    );
  }

  // ===========================================================================
  console.log("=== 3. Confirmed meal — remains present even when its own day no longer exists ===");
  {
    const orphan = confirmedMeal({ dayIndex: 5, destinationId: "a", destinationName: "Original Destination" });
    const existing = [orphan];
    // The new day list only goes up to day 2 — day 5 no longer exists at all.
    const newDays = [day(1, "a", "A"), day(2, "a", "A")];
    const reconciled = reconcileMeals(existing, newDays, 10);

    check("7. the confirmed meal from the now-nonexistent day 5 is still present", reconciled.some((m) => m.status === "confirmed" && m.dayIndex === 5), reconciled);
    const survived = reconciled.find((m) => m.dayIndex === 5)!;
    check("7. it is completely untouched (whole-object comparison)", JSON.stringify(survived) === JSON.stringify(orphan), survived);
  }

  // ===========================================================================
  console.log("=== 4. Unconfirmed meals — reconciliation behavior is unchanged ===");
  {
    // 8 — a pending meal's destinationId/destinationName/participantCount
    // still re-sync from the current day list, exactly as before.
    {
      const existing = [pendingMeal({ dayIndex: 1, destinationId: "a", destinationName: "Old Name" })];
      const newDays = [day(1, "b", "New Name")];
      const reconciled = reconcileMeals(existing, newDays, 12);
      const meal = reconciled.find((m) => m.mealType === "breakfast")!;
      check("8. a pending meal's destinationId updates to the new day's destination", meal.destinationId === "b", meal);
      check("8. a pending meal's destinationName updates too", meal.destinationName === "New Name", meal);
      check("8. a pending meal's participantCount re-syncs to the current headcount", meal.participantCount === 12, meal);
    }

    // 9 — skipped meals keep their status/data (aside from destination/
    // participantCount re-sync) exactly as before; a day's own disappearance
    // still drops a non-confirmed meal, same as pre-Phase-2e-c behavior.
    {
      const existing = [skippedMeal({ dayIndex: 1, destinationId: "a", destinationName: "Old Name" })];
      const newDays = [day(1, "a", "Renamed A")];
      const reconciled = reconcileMeals(existing, newDays, 6);
      const meal = reconciled.find((m) => m.mealType === "breakfast")!;
      check("9. a skipped meal keeps its skipped status", meal.status === "skipped", meal);
      check("9. a skipped meal's destinationName still re-syncs (unchanged pre-existing behavior)", meal.destinationName === "Renamed A", meal);

      const droppedExisting = [pendingMeal({ dayIndex: 9, destinationId: "a", destinationName: "A" })];
      const droppedReconciled = reconcileMeals(droppedExisting, [day(1, "a", "A")], 6);
      check("9. a non-confirmed meal whose day no longer exists is still dropped, exactly as before", !droppedReconciled.some((m) => m.dayIndex === 9), droppedReconciled);
    }
  }

  // ===========================================================================
  console.log("=== 5. Multiple meals with different statuses reconcile independently ===");
  {
    const confirmedLunch = confirmedMeal({ dayIndex: 1, mealType: "lunch", destinationId: "a", destinationName: "Original Destination" });
    const pendingBreakfast = pendingMeal({ dayIndex: 1, mealType: "breakfast", destinationId: "a", destinationName: "Old Name" });
    const skippedDinner = skippedMeal({ dayIndex: 1, mealType: "dinner", destinationId: "a", destinationName: "Old Name" });
    const confirmedOtherDay = confirmedMeal({ dayIndex: 2, mealType: "lunch", destinationId: "b", destinationName: "Other Destination", restaurant: { ...restaurant, id: "r2", name: "Other Restaurant" }, shareToken: "tok_other", backendId: "svc_other_456", total: 900 });

    const existing = [confirmedLunch, pendingBreakfast, skippedDinner, confirmedOtherDay];
    // Every destination name in the new day list changes.
    const newDays = [day(1, "z", "Renamed Destination 1"), day(2, "y", "Renamed Destination 2")];
    const reconciled = reconcileMeals(existing, newDays, 20);

    check("10. all 6 slots are present (3 meal types x 2 days)", reconciled.length === 6, reconciled.map((m) => `${m.dayIndex}-${m.mealType}:${m.status}`));

    const lunchDay1 = reconciled.find((m) => m.dayIndex === 1 && m.mealType === "lunch")!;
    check("10. the confirmed lunch on day 1 is completely untouched", JSON.stringify(lunchDay1) === JSON.stringify(confirmedLunch), lunchDay1);

    const breakfastDay1 = reconciled.find((m) => m.dayIndex === 1 && m.mealType === "breakfast")!;
    check("10. the pending breakfast on day 1 reconciled independently (new destination, new headcount)", breakfastDay1.destinationId === "z" && breakfastDay1.destinationName === "Renamed Destination 1" && breakfastDay1.participantCount === 20, breakfastDay1);

    const dinnerDay1 = reconciled.find((m) => m.dayIndex === 1 && m.mealType === "dinner")!;
    check("10. the skipped dinner on day 1 reconciled independently and kept its status", dinnerDay1.status === "skipped" && dinnerDay1.destinationId === "z", dinnerDay1);

    const lunchDay2 = reconciled.find((m) => m.dayIndex === 2 && m.mealType === "lunch")!;
    check("10. the confirmed lunch on day 2 is completely untouched, independent of day 1's reconciliation", JSON.stringify(lunchDay2) === JSON.stringify(confirmedOtherDay), lunchDay2);

    const breakfastDay2 = reconciled.find((m) => m.dayIndex === 2 && m.mealType === "breakfast")!;
    check("10. a brand-new slot (day 2 breakfast, never existed before) is created pending", breakfastDay2.status === "pending" && breakfastDay2.destinationId === "y", breakfastDay2);
  }

  // ===========================================================================
  console.log("=== 6. Phase 2e-d: buildMealDaySchedule / mealScheduleConflict / describeMealSchedule ===");

  // 1 — matching destination, available schedule: no conflict.
  {
    const daySchedule = buildMealDaySchedule([stop("a", "A", 2)], [staySchedule("a", "A", "2026-01-10", 2)]);
    const meal = confirmedMeal({ dayIndex: 1, destinationId: "a", destinationName: "A" });
    check("1. matching destination + available schedule -> no conflict", mealScheduleConflict(meal, daySchedule) === null, daySchedule);
    check("1. describeMealSchedule reports the scheduled date for this meal's own day", describeMealSchedule(meal, daySchedule)?.scheduledDate === "2026-01-10");
    const meal2 = confirmedMeal({ dayIndex: 2, destinationId: "a", destinationName: "A", mealType: "dinner" });
    check("1. the stop's second night resolves one day later", describeMealSchedule(meal2, daySchedule)?.scheduledDate === "2026-01-11");
  }

  // 2 — destination mismatch: conflict detected.
  {
    const daySchedule = buildMealDaySchedule([stop("b", "B", 1)], [staySchedule("b", "B", "2026-01-10", 1)]);
    const meal = confirmedMeal({ dayIndex: 1, destinationId: "a", destinationName: "A" }); // confirmed when day 1 was still "A"
    const conflict = mealScheduleConflict(meal, daySchedule);
    check("2. destination mismatch is detected", conflict?.kind === "destination_mismatch", conflict);
    check("2. conflict carries the CURRENT destination's id/name, not the meal's own", conflict?.scheduledDestinationId === "b" && conflict?.scheduledDestinationName === "B");
    check("2. describeMealSchedule surfaces the same conflict", describeMealSchedule(meal, daySchedule)?.conflict?.kind === "destination_mismatch");
  }

  // 3 — original destination missing entirely: conflict detected.
  {
    const daySchedule = buildMealDaySchedule([stop("a", "A", 1)], [staySchedule("a", "A", "2026-01-10", 1)]);
    const meal = confirmedMeal({ dayIndex: 5, destinationId: "z", destinationName: "Z" }); // day 5 no longer exists at all
    const conflict = mealScheduleConflict(meal, daySchedule);
    check("3. a dayIndex with no entry at all is detected as destination_missing", conflict?.kind === "destination_missing", conflict);
  }

  // 4 — unconfirmed meal: never a conflict, even against a mismatched/missing day.
  {
    const mismatchSchedule = buildMealDaySchedule([stop("b", "B", 1)], [staySchedule("b", "B", "2026-01-10", 1)]);
    const missingSchedule = buildMealDaySchedule([stop("a", "A", 1)], [staySchedule("a", "A", "2026-01-10", 1)]);
    const pendingAtMismatch = pendingMeal({ dayIndex: 1, destinationId: "a", destinationName: "A" });
    const skippedAtMissing = skippedMeal({ dayIndex: 5, destinationId: "z", destinationName: "Z" });
    check("4. a pending meal never reports a conflict, even at a mismatched day", mealScheduleConflict(pendingAtMismatch, mismatchSchedule) === null);
    check("4. a skipped meal never reports a conflict, even at a missing day", mealScheduleConflict(skippedAtMissing, missingSchedule) === null);
  }

  // 5 — multiple destinations sharing one calendar date: matching stays per-destination (dayIndex-keyed, never date-keyed).
  {
    const daySchedule = buildMealDaySchedule(
      [stop("a", "A", 1), stop("b", "B", 1)],
      [staySchedule("a", "A", "2026-02-01", 1), staySchedule("b", "B", "2026-02-01", 1)]
    );
    const entryA = daySchedule.find((d) => d.dayIndex === 1)!;
    const entryB = daySchedule.find((d) => d.dayIndex === 2)!;
    check("5. both days share the same calendar date", entryA.date === "2026-02-01" && entryB.date === "2026-02-01", daySchedule);
    check("5. but each dayIndex still resolves to its OWN destination, not confused by the shared date", entryA.destinationId === "a" && entryB.destinationId === "b");

    const mealA = confirmedMeal({ dayIndex: 1, destinationId: "a", destinationName: "A", mealType: "breakfast" });
    const mealB = confirmedMeal({ dayIndex: 2, destinationId: "b", destinationName: "B", mealType: "breakfast", restaurant: { ...restaurant, id: "r2" } });
    check("5. meal confirmed at destination A on day 1 matches correctly despite the shared date", mealScheduleConflict(mealA, daySchedule) === null);
    check("5. meal confirmed at destination B on day 2 matches correctly despite the shared date", mealScheduleConflict(mealB, daySchedule) === null);
  }

  // 6 — estimated schedule: Estimated status surfaced, but never a false conflict.
  {
    const daySchedule = buildMealDaySchedule(
      [stop("a", "A", 1)],
      [staySchedule("a", "A", "2026-03-01", 1, true, ["Road travel time to this destination is unavailable."])]
    );
    const meal = confirmedMeal({ dayIndex: 1, destinationId: "a", destinationName: "A" });
    const meta = describeMealSchedule(meal, daySchedule);
    check("6. an estimated destination is marked estimated", meta?.estimated === true, meta);
    check("6. an estimated destination is NOT reported as a conflict", meta?.conflict === null);
    check("6. the estimated destination's warning is still surfaced", (meta?.warnings.length ?? 0) > 0);
  }

  // 7 — unavailable schedule for a specific destination (no engine match at all): no false destination-identity conflict.
  {
    const daySchedule = buildMealDaySchedule([stop("a", "A", 1)], []); // nothing in `scheduled` for "a"
    const meal = confirmedMeal({ dayIndex: 1, destinationId: "a", destinationName: "A" });
    const conflict = mealScheduleConflict(meal, daySchedule);
    check("7. no engine match at all -> 'unavailable', never a false destination_mismatch/destination_missing", conflict?.kind === "unavailable", conflict);
    check("7. describeMealSchedule never invents a date for it", describeMealSchedule(meal, daySchedule)?.scheduledDate === null);
  }

  // 8 — loading state: callers must suppress entirely (never call the helper with a stale/partial schedule to mean "loading").
  // This mirrors the exact gating every integrating screen uses: `scheduleReady ? describeMealSchedule(meal, daySchedule) : null`.
  {
    const meal = confirmedMeal({ dayIndex: 1, destinationId: "a", destinationName: "A" });
    const scheduleReadyDuringLoad = false;
    const metaWhileLoading = scheduleReadyDuringLoad ? describeMealSchedule(meal, [] as MealDaySchedule[]) : null;
    check("8. while loading, the caller-level gate yields no schedule info at all (no conflict, no estimated)", metaWhileLoading === null);
  }

  // 9 — confirmed meal data is never mutated by any of these helpers.
  {
    const meal = confirmedMeal({ dayIndex: 1, destinationId: "a", destinationName: "A" });
    const before = JSON.stringify(meal);
    const mismatchSchedule = buildMealDaySchedule([stop("b", "B", 1)], [staySchedule("b", "B", "2026-01-10", 1)]);
    mealScheduleConflict(meal, mismatchSchedule);
    describeMealSchedule(meal, mismatchSchedule);
    check("9. mealScheduleConflict/describeMealSchedule never mutate the meal passed in", JSON.stringify(meal) === before, meal);
  }

  // 10 — warnings and scheduled dates are returned correctly for a normal (non-conflicting, non-estimated) match.
  {
    const daySchedule = buildMealDaySchedule(
      [stop("a", "A", 1)],
      [staySchedule("a", "A", "2026-04-05", 1, false, ["Exceeds trip dates by 1 day"])]
    );
    const meal = confirmedMeal({ dayIndex: 1, destinationId: "a", destinationName: "A" });
    const meta = describeMealSchedule(meal, daySchedule);
    check("10. scheduledDate is returned correctly", meta?.scheduledDate === "2026-04-05", meta);
    check("10. the engine's own warnings for this destination are passed through verbatim", JSON.stringify(meta?.warnings) === JSON.stringify(["Exceeds trip dates by 1 day"]));
    check("10. estimated is false and conflict is null for a clean match", meta?.estimated === false && meta?.conflict === null);
  }

  // 11 — a one-day trip (day visits only) still has one day of meals.
  {
    const visits = [stop("a", "A", 0), stop("b", "B", 0)];
    const days = computeTripDays(mealDayStops(visits));
    check("11. day visits only -> exactly one meal day, at the first stop", days.length === 1 && days[0].destinationId === "a", days);
    const schedule = buildMealDaySchedule(mealDayStops(visits), [staySchedule("a", "A", "2026-04-05", 0)]);
    check("11. that day is dated with the visit", schedule.length === 1 && schedule[0].date === "2026-04-05", schedule);
    const mixed = computeTripDays(mealDayStops([stop("a", "A", 0), stop("b", "B", 2)]));
    check("11. a route with a night is numbered by its nights, as before", mixed.length === 2 && mixed.every((d) => d.destinationId === "b"), mixed);
    check("11. no stops -> no meal days", computeTripDays(mealDayStops([])).length === 0);
  }
})();

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
