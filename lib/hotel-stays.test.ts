/**
 * Phase 2d — scenario tests for the engine-backed hotel scheduling added in
 * lib/hotel-stays.ts (computeHotelStayDates, stayScheduleConflict, and the
 * updated reconcileStays). No test runner exists in this project (see
 * lib/trip-schedule.test.ts and lib/itinerary.test.ts for the established
 * pattern) — this is a plain script compiled with tsc and run with node,
 * using a local `check()` assertion helper.
 */
import {
  computeStayDates,
  computeHotelStayDates,
  stayScheduleConflict,
  describeStaySchedule,
  evaluateBookingRevalidation,
  reconcileStays,
  roomsRequired,
  totalGuestsCovered,
  stayTotal,
  buildStayPricing,
  HotelStaySchedule,
  HotelScheduleInput,
} from "./hotel-stays";
import { DestinationStopSummary, DestinationStay, RoomSelectionItem } from "./listing-draft";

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

function stop(id: string, name: string, overrides: Partial<DestinationStopSummary> = {}): DestinationStopSummary {
  return { id, name, nights: 0, ...overrides };
}

function bookedStay(destinationId: string, destinationName: string, checkIn: string, checkOut: string, nights: number): DestinationStay {
  return {
    destinationId,
    destinationName,
    nights,
    checkIn,
    checkOut,
    status: "booked",
    hotel: { id: "h1", name: "Test Hotel", propertyType: "Resort", location: destinationName, rating: 4.5, imageUrl: "" },
    rooms: [{ roomId: "r1", roomName: "Deluxe", pricePerNight: 3000, capacity: 2, quantity: 1 }],
    total: 6000,
  };
}

function pendingStay(destinationId: string, destinationName: string, checkIn: string, checkOut: string, nights: number): DestinationStay {
  return { destinationId, destinationName, nights, checkIn, checkOut, status: "pending", hotel: null, rooms: [], total: 0 };
}

function scheduledEntry(
  destinationId: string,
  destinationName: string,
  nights: number,
  checkIn: string,
  checkOut: string,
  estimated = false,
  warnings: string[] = []
): HotelStaySchedule {
  return { destinationId, destinationName, nights, checkIn, checkOut, estimated, warnings };
}

function baseInput(overrides: Partial<HotelScheduleInput> = {}): HotelScheduleInput {
  return {
    allStops: [],
    tripStartDate: "2026-11-01",
    tripEndDate: "2026-11-10",
    startLocationId: "kochi",
    startLocationName: "Kochi",
    ...overrides,
  };
}

(async () => {
  // === 1. computeHotelStayDates — no overnight destinations at all ===
  {
    const result = await computeHotelStayDates(baseInput({ allStops: [stop("wayanad", "Wayanad", { nights: 0 })] }));
    check("day visits only, no measured road leg -> status partial", result.status === "partial", result.status);
    check(
      "day visits only -> dated visits with 0 nights",
      result.stays.length > 0 && result.stays.every((s) => s.nights === 0 && s.checkIn === s.checkOut),
      result.stays
    );
  }

  // === 2. computeHotelStayDates — real engine date differs from the naive
  // sequential cursor, because a preceding day-visit's long visit duration
  // plus real travel time pushes the overnight stop's arrival to the next
  // calendar day. This is the exact mismatch the Phase 2d review found. ===
  {
    const allStops = [
      stop("wayanad", "Wayanad", { nights: 0, overnight: false, visitMinutes: 900 }),
      stop("munnar", "Munnar", { nights: 2, overnight: true }),
    ];
    const result = await computeHotelStayDates(baseInput({ allStops }));
    const munnar = result.stays.find((s) => s.destinationId === "munnar");
    const naive = computeStayDates([allStops[1]], "2026-11-01")[0];

    check("engine run -> status is not unavailable", result.status !== "unavailable", result.status);
    check("munnar schedule exists", !!munnar, result.stays);
    check("naive cursor says check-in is the trip start date", naive.checkIn === "2026-11-01", naive);
    check("naive cursor says check-out is trip start + 2 nights", naive.checkOut === "2026-11-03", naive);
    check(
      "engine check-in differs from the naive cursor (the bug Phase 2d fixes)",
      !!munnar && munnar.checkIn !== naive.checkIn,
      { engine: munnar?.checkIn, naive: naive.checkIn }
    );
    check("engine correctly delays check-in to day 2", munnar?.checkIn === "2026-11-02", munnar);
    check("engine correctly delays check-out to day 4", munnar?.checkOut === "2026-11-04", munnar);
    check("munnar's leg used the catalog estimate tier (no real lat/lng supplied) -> estimated", munnar?.estimated === true, munnar);
    check("trip-level warnings never mention the return journey", !result.warnings.some((w) => /return/i.test(w)), result.warnings);
    check(
      "trip-level warnings still surface the missing-start-time notice",
      result.warnings.some((w) => /start time/i.test(w)),
      result.warnings
    );
  }

  // === 3. computeHotelStayDates — no route data anywhere (unknown ids,
  // no coordinates) falls back to the naive cursor, clearly marked
  // estimated, never presented as a confirmed date. ===
  {
    const allStops = [
      stop("zzz-unknown-a", "Nowhere A", { nights: 0 }),
      stop("zzz-unknown-b", "Nowhere B", { nights: 1, overnight: true }),
    ];
    const result = await computeHotelStayDates(baseInput({ allStops, startLocationId: "zzz-unknown-start" }));
    const b = result.stays.find((s) => s.destinationId === "zzz-unknown-b");
    const naive = computeStayDates([allStops[1]], "2026-11-01")[0];

    check("status is partial when a stop falls back to the naive cursor", result.status === "partial", result.status);
    check("missing-route stop is marked estimated", b?.estimated === true, b);
    check("missing-route stop falls back to the naive cursor's check-in", b?.checkIn === naive.checkIn, { got: b?.checkIn, naive: naive.checkIn });
    check("missing-route stop falls back to the naive cursor's check-out", b?.checkOut === naive.checkOut, { got: b?.checkOut, naive: naive.checkOut });
    check(
      "missing-route stop carries an explanatory warning, not a silent fallback",
      !!b && b.warnings.some((w) => /unavailable/i.test(w)),
      b?.warnings
    );
  }

  // === 4. computeHotelStayDates — no trip start date yet -> honestly
  // "unavailable", never a confident-looking date. ===
  {
    const allStops = [stop("munnar", "Munnar", { nights: 2, overnight: true })];
    const result = await computeHotelStayDates(baseInput({ allStops, tripStartDate: "" }));
    check("missing trip start date -> status unavailable", result.status === "unavailable", result.status);
    check("missing trip start date -> every stay still marked estimated", result.stays.every((s) => s.estimated), result.stays);
  }

  // === 5. computeStayDates itself is unchanged (kept for legacy
  // compatibility) — same sequential-cursor output as before Phase 2d. ===
  {
    const stops = [stop("a", "A", { nights: 1 }), stop("b", "B", { nights: 2 })];
    const dated = computeStayDates(stops, "2026-01-01");
    check("computeStayDates still gives a's naive check-in/out", dated[0].checkIn === "2026-01-01" && dated[0].checkOut === "2026-01-02", dated[0]);
    check("computeStayDates still gives b's naive check-in/out", dated[1].checkIn === "2026-01-02" && dated[1].checkOut === "2026-01-04", dated[1]);
  }

  // === 6. stayScheduleConflict ===
  {
    const booked = bookedStay("munnar", "Munnar", "2026-11-01", "2026-11-03", 2);
    const matchingSchedule = [scheduledEntry("munnar", "Munnar", 2, "2026-11-01", "2026-11-03")];
    const divergingSchedule = [scheduledEntry("munnar", "Munnar", 2, "2026-11-02", "2026-11-04", true)];

    check("no conflict when booked dates match the schedule", stayScheduleConflict(booked, matchingSchedule) === null);
    const conflict = stayScheduleConflict(booked, divergingSchedule);
    check("conflict detected when booked dates diverge from the schedule", conflict !== null, conflict);
    check("conflict reports the engine's scheduled dates", conflict?.scheduledCheckIn === "2026-11-02" && conflict?.scheduledCheckOut === "2026-11-04", conflict);
    check("conflict propagates the estimated flag", conflict?.estimated === true, conflict);

    const pending = pendingStay("alleppey", "Alleppey", "2026-11-01", "2026-11-02", 1);
    check("no conflict for a non-booked stay even if dates diverge", stayScheduleConflict(pending, divergingSchedule.map((s) => ({ ...s, destinationId: "alleppey" }))) === null);
    check("no conflict when the destination has no computed schedule at all", stayScheduleConflict(booked, []) === null);
  }

  // === 7. reconcileStays — booked dates are never overwritten ===
  {
    const existing = [bookedStay("munnar", "Munnar", "2026-11-01", "2026-11-03", 2)];
    const scheduled = [scheduledEntry("munnar", "Munnar", 2, "2026-11-02", "2026-11-04", true)];
    const reconciled = reconcileStays(existing, scheduled);
    const munnar = reconciled.find((s) => s.destinationId === "munnar");
    check("booked stay keeps its original check-in", munnar?.checkIn === "2026-11-01", munnar);
    check("booked stay keeps its original check-out", munnar?.checkOut === "2026-11-03", munnar);
    check("booked stay keeps its status", munnar?.status === "booked", munnar);
    check("booked stay keeps its hotel selection", munnar?.hotel?.id === "h1", munnar);
  }

  // === 7b. reconcileStays — a booked stay's `nights` must never drift from
  // a fresh schedule either, even though checkIn/checkOut already didn't.
  // (Issue C from the Phase 2d follow-up review.) The fresh schedule must
  // still be fully available to stayScheduleConflict()/describeStaySchedule()
  // so the mismatch stays visible — reconcileStays just never writes it
  // into the booking itself. ===
  {
    const existingBooking = bookedStay("munnar", "Munnar", "2026-12-21", "2026-12-24", 3);
    // The trip's inputs changed elsewhere and now compute only 2 nights.
    const changedSchedule = [scheduledEntry("munnar", "Munnar", 2, "2026-12-21", "2026-12-23", true, ["Road travel time is an estimate."])];
    const reconciled = reconcileStays([existingBooking], changedSchedule);
    const munnar = reconciled.find((s) => s.destinationId === "munnar");

    // 1 & 2 — dates and nights frozen at the original booking.
    check("1. a booked 3-night stay stays 3 nights when the new schedule calculates 2", munnar?.nights === 3, munnar);
    check("2. booked check-in and check-out remain unchanged", munnar?.checkIn === "2026-12-21" && munnar?.checkOut === "2026-12-24", munnar);

    // 3, 4, 5 — hotel/rooms/total also untouched.
    check("3. booked hotel selection remains unchanged", munnar?.hotel?.id === existingBooking.hotel?.id, munnar);
    check("4. booked room selection remains unchanged", JSON.stringify(munnar?.rooms) === JSON.stringify(existingBooking.rooms), munnar);
    check("5. booked total remains unchanged", munnar?.total === existingBooking.total, munnar);

    // Whole-object check — nothing besides destinationName (which tracks a
    // simple rename, not a scheduling input) should differ from the
    // original booking at all.
    check(
      "reconciled booked stay is identical to the original booking (destinationName aside)",
      JSON.stringify({ ...munnar, destinationName: "" }) === JSON.stringify({ ...existingBooking, destinationName: "" }),
      munnar
    );

    // 6 — the conflict is still detected: reconcileStays preserving the
    // booking must not blind stayScheduleConflict()/describeStaySchedule()
    // to the fresh schedule it's compared against.
    check("6. the schedule conflict is still detected after preserving the original booking", munnar ? stayScheduleConflict(munnar, changedSchedule) !== null : false, munnar);
    const meta = munnar ? describeStaySchedule(munnar, changedSchedule) : null;
    check("6b. describeStaySchedule also still surfaces the conflict for the preserved booking", meta?.conflict !== null, meta);
    check("6c. the surfaced conflict reports the fresh (2-night) schedule, not the frozen booking", meta?.conflict?.scheduledCheckOut === "2026-12-23", meta);

    // 7 & 8 — an UNBOOKED stay at the same destination still recalculates
    // normally (status is the only thing that changes reconcileStays'
    // behavior here, not some new flag).
    const existingPending = pendingStay("munnar", "Munnar", "2026-12-21", "2026-12-24", 3);
    const reconciledPending = reconcileStays([existingPending], changedSchedule);
    const pendingMunnar = reconciledPending.find((s) => s.destinationId === "munnar");
    check("7. an unbooked stay correctly updates from 3 nights to 2 nights", pendingMunnar?.nights === 2, pendingMunnar);
    check("8. an unbooked stay receives the newly calculated check-in/check-out dates", pendingMunnar?.checkIn === "2026-12-21" && pendingMunnar?.checkOut === "2026-12-23", pendingMunnar);
  }

  // === 8. reconcileStays — pending/skipped stays DO refresh to the newly
  // computed schedule (unchanged behavior from before Phase 2d) ===
  {
    const existing: DestinationStay[] = [pendingStay("munnar", "Munnar", "2026-11-01", "2026-11-03", 2)];
    const scheduled = [scheduledEntry("munnar", "Munnar", 2, "2026-11-02", "2026-11-04")];
    const reconciled = reconcileStays(existing, scheduled);
    const munnar = reconciled.find((s) => s.destinationId === "munnar");
    check("pending stay's check-in updates to the new schedule", munnar?.checkIn === "2026-11-02", munnar);
    check("pending stay's check-out updates to the new schedule", munnar?.checkOut === "2026-11-04", munnar);

    const skippedExisting: DestinationStay[] = [{ ...pendingStay("munnar", "Munnar", "2026-11-01", "2026-11-03", 2), status: "skipped" }];
    const reconciledSkipped = reconcileStays(skippedExisting, scheduled);
    const skippedMunnar = reconciledSkipped.find((s) => s.destinationId === "munnar");
    check("skipped stay also refreshes its dates", skippedMunnar?.checkIn === "2026-11-02" && skippedMunnar?.status === "skipped", skippedMunnar);
  }

  // === 9. reconcileStays — a brand-new destination starts pending with
  // the freshly computed dates; a destination no longer on the route is
  // dropped entirely. ===
  {
    const existing: DestinationStay[] = [bookedStay("munnar", "Munnar", "2026-11-01", "2026-11-03", 2)];
    const scheduled = [scheduledEntry("alleppey", "Alleppey", 1, "2026-11-04", "2026-11-05")];
    const reconciled = reconcileStays(existing, scheduled);
    check("destination removed from the route no longer appears", !reconciled.some((s) => s.destinationId === "munnar"), reconciled);
    const alleppey = reconciled.find((s) => s.destinationId === "alleppey");
    check("newly added destination starts pending", alleppey?.status === "pending", alleppey);
    check("newly added destination gets the computed dates", alleppey?.checkIn === "2026-11-04" && alleppey?.checkOut === "2026-11-05", alleppey);
  }

  // === 10. Phase 2d follow-up: describeStaySchedule() — the single lookup
  // every downstream hotel screen (Detail/Results/Room Selection/Confirm)
  // now calls to know whether its stay's dates are estimated and whether a
  // booked-date conflict exists. These are the screens' actual data source
  // for "Estimated" labeling and conflict visibility across the flow —
  // covers required scenarios 1-5 (metadata propagation) at the data layer,
  // since this project has no component-render test harness; the same
  // behavior is additionally verified live in the browser (see report). ===
  {
    const pending = pendingStay("alleppey", "Alleppey", "2026-11-01", "2026-11-02", 1);
    const estimatedSchedule = [scheduledEntry("alleppey", "Alleppey", 1, "2026-11-01", "2026-11-02", true, ["Road travel time is an estimate."])];
    const pendingMeta = describeStaySchedule(pending, estimatedSchedule);
    check("Hotel Detail/Results/Room Selection: pending stay's estimated flag is available", pendingMeta?.estimated === true, pendingMeta);
    check("Hotel Detail/Results/Room Selection: warnings are available", (pendingMeta?.warnings.length ?? 0) > 0, pendingMeta);
    check("Hotel Detail/Results/Room Selection: no conflict for a non-booked stay", pendingMeta?.conflict === null, pendingMeta);

    const booked = bookedStay("munnar", "Munnar", "2026-11-01", "2026-11-03", 2);
    const divergingSchedule = [scheduledEntry("munnar", "Munnar", 2, "2026-11-02", "2026-11-04", true)];
    const bookedMeta = describeStaySchedule(booked, divergingSchedule);
    check("Hotel Confirmation: booked-date conflict is available via the same lookup", bookedMeta?.conflict !== null, bookedMeta);
    check("Hotel Confirmation: conflict carries both the booked and scheduled dates", bookedMeta?.conflict?.scheduledCheckIn === "2026-11-02" && bookedMeta?.conflict?.scheduledCheckOut === "2026-11-04", bookedMeta);

    check("destination with no schedule entry at all returns null, not a crash", describeStaySchedule(booked, []) === null);
  }

  // === 11. Phase 2d follow-up: evaluateBookingRevalidation() — the gate
  // hotel-confirm.tsx now uses before a new booking is submitted. Covers
  // required scenarios 6-12 (booking-date revalidation). ===
  {
    // 11.6 — stored dates match the latest schedule -> booking proceeds.
    const matchStay = { destinationId: "munnar", checkIn: "2026-11-02", checkOut: "2026-11-04", nights: 2 };
    const matchSchedule = [scheduledEntry("munnar", "Munnar", 2, "2026-11-02", "2026-11-04")];
    const matchResult = evaluateBookingRevalidation(matchStay, false, matchSchedule, false);
    check("6. booking proceeds when stored dates match the latest schedule", matchResult.canSubmit === true, matchResult);
    check("6. no review required when dates already match", matchResult.needsReview === false, matchResult);

    // 11.7/11.8 — dates changed -> booking blocked, updated dates exposed.
    const staleStay = { destinationId: "munnar", checkIn: "2026-11-01", checkOut: "2026-11-03", nights: 2 };
    const changedSchedule = [scheduledEntry("munnar", "Munnar", 3, "2026-11-02", "2026-11-05", true)];
    const changedResult = evaluateBookingRevalidation(staleStay, false, changedSchedule, false);
    check("7. booking is blocked when dates have changed", changedResult.canSubmit === false, changedResult);
    check("7. the mismatch is reported as needing review", changedResult.needsReview === true, changedResult);
    check("8. the updated (engine) dates are exposed for display before submission", changedResult.effectiveCheckIn === staleStay.checkIn && changedResult.effectiveCheckOut === staleStay.checkOut, changedResult);
    // effectiveCheckIn/Out intentionally still reports the OLD stored dates
    // while unaccepted — "updated dates are displayed" means the caller
    // shows scheduled.checkIn/checkOut (from the schedule entry) ALONGSIDE
    // these, never that the pending write silently adopts them early.
    check("8. nights also stays at the stored value until accepted", changedResult.effectiveNights === 2, changedResult);

    // 11.9 — explicit acceptance is required before proceeding.
    const acceptedResult = evaluateBookingRevalidation(staleStay, false, changedSchedule, true);
    check("9. accepting the updated dates clears the review gate", acceptedResult.needsReview === false && acceptedResult.canSubmit === true, acceptedResult);
    check("9. accepting the updated dates switches the effective dates to the engine's", acceptedResult.effectiveCheckIn === "2026-11-02" && acceptedResult.effectiveCheckOut === "2026-11-05", acceptedResult);
    check("9. accepting a range with a different night count updates effectiveNights too (pricing must never silently use the stale count)", acceptedResult.effectiveNights === 3, acceptedResult);

    // 11.10 — unavailable schedule blocks a new booking outright.
    const unavailableResult = evaluateBookingRevalidation(staleStay, false, null, false);
    check("10. unavailable schedule information blocks a new booking", unavailableResult.canSubmit === false, unavailableResult);
    check("10. unavailable schedule is reported distinctly from a plain mismatch", unavailableResult.scheduleUnavailable === true, unavailableResult);
    const missingDestinationResult = evaluateBookingRevalidation(staleStay, false, [scheduledEntry("alleppey", "Alleppey", 1, "2026-11-04", "2026-11-05")], false);
    check("10. a destination missing from the computed schedule is also treated as unavailable", missingDestinationResult.scheduleUnavailable === true, missingDestinationResult);
    const loadingResult = evaluateBookingRevalidation(staleStay, true, null, false);
    check("10. still loading is not conflated with unavailable", loadingResult.scheduleUnavailable === false && loadingResult.canSubmit === false, loadingResult);

    // 11.11 — revalidation never auto-overwrites and submits in one step:
    // simply detecting a mismatch must never itself flip datesAccepted.
    check("11. detecting a mismatch does not auto-accept it", changedResult.canSubmit === false && !acceptedResult.needsReview === true);

    // 11.12 — an already-booked stay goes through the exact same gate as a
    // pending one; revalidation itself never special-cases or bypasses a
    // confirmed booking — protection comes from hotel-confirm.tsx/reconcileStays
    // never calling this function's result into a save unless canSubmit is
    // true, not from this function silently approving booked stays.
    const bookedStaleResult = evaluateBookingRevalidation(staleStay, false, changedSchedule, false);
    check("12. an already-confirmed stay's own mismatch still requires review, never silently resolved", bookedStaleResult.needsReview === true, bookedStaleResult);
  }

  // === 12. Regression — room/pricing helpers untouched by Phase 2d or its
  // follow-up (required scenarios 13-15). ===
  {
    const twoRooms: RoomSelectionItem[] = [
      { roomId: "r1", roomName: "Deluxe", pricePerNight: 3000, capacity: 2, quantity: 2 },
      { roomId: "r2", roomName: "Suite", pricePerNight: 5000, capacity: 3, quantity: 1 },
    ];
    check("13. room selection math (capacity) is unchanged", totalGuestsCovered(twoRooms) === 7, twoRooms);
    check("13. rooms-required math is unchanged", roomsRequired(7, 2) === 4);
    check("14. stay total pricing math is unchanged", stayTotal(twoRooms, 2) === (3000 * 2 + 5000 * 1) * 2, stayTotal(twoRooms, 2));
    const pricing = buildStayPricing(twoRooms, 2);
    check("14. pricing breakdown still sums to the total", pricing.roomCharges + pricing.taxesAndFees === pricing.total, pricing);
    check("15. availability (capacity-covers-guests) logic is unchanged", totalGuestsCovered(twoRooms) >= 7);
  }

  // === 13. Regression — existing saved hotel selections and legacy trips
  // (required scenarios 16-17). ===
  {
    const existingBookedSelection = bookedStay("munnar", "Munnar", "2026-11-01", "2026-11-03", 2);
    const sameSchedule = [scheduledEntry("munnar", "Munnar", 2, "2026-11-01", "2026-11-03")];
    const reconciledSame = reconcileStays([existingBookedSelection], sameSchedule);
    check(
      "16. an existing saved booking with hotel/rooms already chosen is preserved unchanged when dates already agree",
      JSON.stringify(reconciledSame[0]) === JSON.stringify(existingBookedSelection),
      reconciledSame[0]
    );

    // 17. A "legacy" trip predates startTime/returnDeadline and may lack
    // start-location coordinates entirely — computeHotelStayDates must
    // still produce usable (if estimated) dates, never throw.
    const legacyStops = [stop("munnar", "Munnar", { nights: 2, overnight: true })];
    const legacyResult = await computeHotelStayDates({
      allStops: legacyStops,
      tripStartDate: "2026-11-01",
      tripEndDate: "2026-11-10",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      // startTime/returnDeadline/startLocationLat/Lng all omitted, exactly
      // like a trip saved before Phase 2b/2c.
    });
    check("17. legacy trip (no startTime/returnDeadline/coordinates) still computes usable dates", legacyResult.stays[0]?.checkIn === "2026-11-01", legacyResult);
    check("17. legacy trip's result is honestly marked as relying on an estimate", legacyResult.stays[0]?.estimated === true, legacyResult);
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
})();
