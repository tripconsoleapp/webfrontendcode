/**
 * Phase 2c — scenario tests for generateItinerary() now that it's driven by
 * lib/trip-schedule.ts's computeTripSchedule(). No test runner exists in
 * this project (see lib/trip-schedule.test.ts and lib/map-planner-handoff.test.ts
 * for the established pattern) — this is a plain script compiled with tsc
 * and run with node, using a local `check()` assertion helper.
 */
import {
  generateItinerary,
  generatedStopOrder,
  isItineraryOrderStale,
  recomputeDay,
  computeTripDayDates,
  legacyMealDateMap,
  findAvailableActivitiesForAddBlock,
  findAvailableMealsForAddBlock,
} from "./itinerary";
import {
  DestinationStopSummary,
  ServicesDraft,
  DEFAULT_SERVICES_DRAFT,
  DestinationStay,
  MealInstance,
  DestinationActivityPlan,
} from "./listing-draft";
import { RouteLeg } from "./routing";
import { getHiddenGemsForDestination } from "./mock-activity-catalog";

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

function leg(distanceKm: number, durationMin: number): RouteLeg {
  return { status: "ok", from: { lat: 0, lng: 0 }, to: { lat: 0, lng: 0 }, coordinates: [], distanceKm, durationMin } as unknown as RouteLeg;
}

function unavailableLeg(): RouteLeg {
  return { status: "unavailable", from: { lat: 0, lng: 0 }, to: { lat: 0, lng: 0 }, reason: "Road route unavailable between these two points." };
}

function emptyServices(): ServicesDraft {
  return JSON.parse(JSON.stringify(DEFAULT_SERVICES_DRAFT));
}

function servicesWithHotelStay(destinationId: string, destinationName: string, checkIn: string, checkOut: string, nights: number): ServicesDraft {
  const services = emptyServices();
  const stay: DestinationStay = {
    destinationId,
    destinationName,
    nights,
    checkIn,
    checkOut,
    status: "booked",
    hotel: { id: "h1", name: "Test Hotel", propertyType: "Resort", location: destinationName, rating: 4.5, imageUrl: "" },
    rooms: [],
    total: 5000,
  };
  services.hotel.stays.push(stay);
  return services;
}

function withMeal(
  services: ServicesDraft,
  dayIndex: number,
  destinationId: string,
  destinationName: string,
  mealType: MealInstance["mealType"] = "lunch"
): ServicesDraft {
  const meal: MealInstance = {
    dayIndex,
    destinationId,
    destinationName,
    mealType,
    status: "confirmed",
    restaurant: { id: "r1", name: "Test Restaurant", cuisine: "Kerala", location: destinationName, imageUrl: "", rating: 4.2, capacity: 50 },
    planningMode: "manual",
    selections: [],
    responses: [],
    shareToken: null,
    participantCount: 4,
    total: 1200,
  };
  services.restaurant.meals.push(meal);
  return services;
}

function withActivity(services: ServicesDraft, destinationId: string, destinationName: string, date: string): ServicesDraft {
  const plan: DestinationActivityPlan = {
    destinationId,
    destinationName,
    status: "has_activities",
    activities: [
      {
        id: "act1",
        activityId: "cat-act1",
        name: "Test Activity",
        imageUrl: "",
        date,
        startTime: "14:00",
        endTime: "16:00",
        durationHours: 2,
        participants: 4,
        pricingType: "per_person",
        unitPrice: 500,
        total: 2000,
      },
    ],
  };
  services.activities.destinations.push(plan);
  return services;
}

// ===========================================================================
console.log("=== 0. A day visit lasts until its meals and activities are over ===");
{
  const visit = (id: string, name: string) => stop(id, name, { nights: 0, overnight: false, visitMinutes: 60, lat: 1, lng: 1 });
  const build = (stops: DestinationStopSummary[], services: ServicesDraft, legMin = 60, returnDeadline?: string) =>
    generateItinerary({
      stops, startDate: "2026-04-01", endDate: "2026-04-01", startTime: "08:00", returnDeadline, startLocationId: "x", startLocationName: "Start",
      services, roadLegs: stops.map(() => leg(40, legMin)), returnLeg: leg(40, legMin),
    });
  const block = (d: ReturnType<typeof build>, title: string) => d.days.flatMap((x) => x.blocks).find((b) => b.title.startsWith(title));
  const errors = (d: ReturnType<typeof build>) => d.days.flatMap((x) => x.conflicts).filter((c) => c.level === "error").map((c) => c.message);

  const none = build([visit("a", "A")], emptyServices());
  check("nothing planned -> return right after the visit, as before", block(none, "Return")?.startTime === "10:00", block(none, "Return"));

  const lunch = build([visit("a", "A")], withMeal(emptyServices(), 1, "a", "A"));
  check("return waits for lunch", block(lunch, "Return")?.startTime === "14:00", block(lunch, "Return"));
  check("no overlap left", errors(lunch).length === 0, errors(lunch));

  const act = build([visit("a", "A")], withActivity(withMeal(emptyServices(), 1, "a", "A"), "a", "A", "2026-04-01"));
  check("return waits for the later activity", block(act, "Return")?.startTime === "16:00", block(act, "Return"));

  const breakfast = build([visit("a", "A")], withMeal(emptyServices(), 1, "a", "A", "breakfast"), 90);
  check("breakfast starts on arrival", block(breakfast, "Breakfast")?.startTime === "09:30", block(breakfast, "Breakfast"));
  check("breakfast doesn't overlap the drive", errors(breakfast).length === 0, errors(breakfast));

  const two = build([visit("a", "A"), visit("b", "B")], withActivity(withMeal(emptyServices(), 1, "a", "A"), "b", "B", "2026-04-01"));
  check("the next stop waits for lunch too", block(two, "Transfer to B")?.startTime === "14:00", block(two, "Transfer to B"));
  check("and the return for the activity there", block(two, "Return")?.startTime === "16:00", block(two, "Return"));
  check("an activity during the drive is still flagged", errors(two).length === 1, errors(two));

  const late = build([visit("a", "A")], withMeal(emptyServices(), 1, "a", "A"), 60, "14:30");
  check("missing the return deadline is reported", late.feasible === false && late.days.some((d) => d.conflicts.some((c) => c.message.includes("return deadline"))));

  const early = emptyServices();
  withActivity(early, "a", "A", "2026-04-01");
  Object.assign(early.activities.destinations[0].activities[0], { startTime: "06:00", endTime: "07:00" });
  check("an activity over before departure is flagged", errors(build([visit("a", "A")], early)).some((m) => m.includes("before the group reaches A")));

  const night = generateItinerary({
    stops: [stop("a", "A", { nights: 1, overnight: true, visitMinutes: 60, lat: 1, lng: 1 })], startDate: "2026-04-01", endDate: "2026-04-02", startTime: "08:00",
    startLocationId: "x", startLocationName: "Start", services: withMeal(emptyServices(), 1, "a", "A"), roadLegs: [leg(40, 60)], returnLeg: leg(40, 60),
  });
  check("an overnight stop still leaves at 08:00 next day", block(night, "Return")?.startTime === "08:00" && block(night, "Return")?.date === "2026-04-02", block(night, "Return"));
}

// ===========================================================================
console.log("=== 1. One-day trip with one day-visit destination ===");
{
  const a = stop("a", "Alleppey", { nights: 0, overnight: false, visitMinutes: 120, lat: 1, lng: 1 });
  const draft = generateItinerary({
    stops: [a],
    startDate: "2026-02-01",
    endDate: "2026-02-01",
    startTime: "09:00",
    startLocationId: "kochi",
    startLocationName: "Kochi",
    services: emptyServices(),
    roadLegs: [leg(60, 90)],
  });
  check("exactly one day generated (old nights-only model would produce zero)", draft.days.length === 1, draft.days.length);
  check("the one day is Alleppey", draft.days[0]?.destinationId === "a");
  check("a travel block exists", draft.days[0]?.blocks.some((b) => b.type === "travel"));
  check("no check-in/check-out block for a non-overnight stop", !draft.days[0]?.blocks.some((b) => b.type === "check_in" || b.type === "check_out"));
}

// ===========================================================================
console.log("=== 2. Multiple destinations on the same day ===");
{
  const a = stop("a", "Fort Kochi", { nights: 0, overnight: false, visitMinutes: 60, lat: 1, lng: 1 });
  const b = stop("b", "Mattancherry", { nights: 0, overnight: false, visitMinutes: 60, lat: 1.01, lng: 1.01 });
  const draft = generateItinerary({
    stops: [a, b],
    startDate: "2026-02-01",
    endDate: "2026-02-01",
    startTime: "09:00",
    startLocationId: "kochi",
    startLocationName: "Kochi",
    services: emptyServices(),
    roadLegs: [leg(5, 15), leg(3, 10)],
  });
  check("exactly one day generated", draft.days.length === 1, draft.days.length);
  check("both destinations recorded on that day", (draft.days[0]?.destinationIds ?? []).length === 2, draft.days[0]?.destinationIds);
  check("both destinations have their own stopSchedules entry", draft.days[0]?.stopSchedules?.length === 2);
  // 2 arrival legs + 1 same-day return leg (the trip is a single day) = 3.
  const arrivalTravelBlocks = draft.days[0]?.blocks.filter((bl) => bl.type === "travel" && !bl.title.startsWith("Return to")) ?? [];
  check("one travel block per arrival (excluding the same-day return leg)", arrivalTravelBlocks.length === 2, arrivalTravelBlocks);
}

// ===========================================================================
console.log("=== 3. Multiple destinations with different visit durations ===");
{
  const a = stop("a", "Quick Stop", { nights: 0, overnight: false, visitMinutes: 30, visitMinutesIsEstimate: false, lat: 1, lng: 1 });
  const b = stop("b", "Long Stop", { nights: 0, overnight: false, visitMinutes: 240, visitMinutesIsEstimate: false, lat: 1.01, lng: 1.01 });
  const draft = generateItinerary({
    stops: [a, b],
    startDate: "2026-02-01",
    endDate: "2026-02-01",
    startTime: "08:00",
    startLocationId: "kochi",
    startLocationName: "Kochi",
    services: emptyServices(),
    roadLegs: [leg(5, 10), leg(3, 10)],
  });
  const schedA = draft.days[0]?.stopSchedules?.find((s) => s.destinationId === "a");
  const schedB = draft.days[0]?.stopSchedules?.find((s) => s.destinationId === "b");
  check("Quick Stop keeps its own 30-minute visit duration", schedA?.visitMinutes === 30, schedA);
  check("Long Stop keeps its own 240-minute visit duration", schedB?.visitMinutes === 240, schedB);
  check("neither visit duration is flagged as an estimate (both were set explicitly)", schedA?.visitMinutesIsEstimate === false && schedB?.visitMinutesIsEstimate === false);
}

// ===========================================================================
console.log("=== 4. Day-visit and overnight destination combination ===");
{
  const a = stop("a", "Day Spot", { nights: 0, overnight: false, visitMinutes: 90, lat: 1, lng: 1 });
  const b = stop("b", "Night Spot", { nights: 1, overnight: true, visitMinutes: 120, lat: 1.02, lng: 1.02 });
  let services = emptyServices();
  services = servicesWithHotelStay("b", "Night Spot", "2026-02-01", "2026-02-02", 1);
  const draft = generateItinerary({
    stops: [a, b],
    startDate: "2026-02-01",
    endDate: "2026-02-03",
    startTime: "08:00",
    startLocationId: "kochi",
    startLocationName: "Kochi",
    services,
    roadLegs: [leg(10, 20), leg(5, 15)],
  });
  check("day-visit destination appears", draft.days.some((d) => d.destinationIds?.includes("a")));
  check("overnight destination appears with a check-in", draft.days.some((d) => d.blocks.some((bl) => bl.type === "check_in" && bl.destinationId === "b")));
  check("a checkout day exists for the overnight stop", draft.days.some((d) => d.blocks.some((bl) => bl.type === "check_out" && bl.destinationId === "b")));
  {
    const dayVisitDate = draft.days.find((d) => d.destinationIds?.includes("a"))?.date;
    const checkoutDate = draft.days.find((d) => d.blocks.some((bl) => bl.type === "check_out"))?.date;
    check(
      "day-visit arrival date is before the overnight stop's checkout date",
      !!dayVisitDate && !!checkoutDate && dayVisitDate <= checkoutDate,
      { dayVisitDate, checkoutDate }
    );
  }
}

// ===========================================================================
console.log("=== 5. Consecutive overnight destinations ===");
{
  const a = stop("a", "Stop A", { nights: 1, overnight: true, visitMinutes: 120, lat: 1, lng: 1 });
  const b = stop("b", "Stop B", { nights: 1, overnight: true, visitMinutes: 120, lat: 1.1, lng: 1.1 });
  const draft = generateItinerary({
    stops: [a, b],
    startDate: "2026-03-01",
    endDate: "2026-03-05",
    startTime: "08:00",
    startLocationId: "kochi",
    startLocationName: "Kochi",
    services: emptyServices(),
    roadLegs: [leg(50, 90), leg(60, 100)],
  });
  const arrivalA = draft.days.find((d) => d.stopSchedules?.some((s) => s.destinationId === "a"))?.date;
  const arrivalB = draft.days.find((d) => d.stopSchedules?.some((s) => s.destinationId === "b"))?.date;
  check("Stop A and Stop B arrive on different calendar days", arrivalA !== undefined && arrivalB !== undefined && arrivalA !== arrivalB, { arrivalA, arrivalB });
  check("Stop B arrives strictly after Stop A", !!arrivalA && !!arrivalB && arrivalB > arrivalA);
}

// ===========================================================================
console.log("=== 6. Return journey after the final destination ===");
{
  const a = stop("a", "Only Stop", { nights: 0, overnight: false, visitMinutes: 60, lat: 1, lng: 1 });
  const draft = generateItinerary({
    stops: [a],
    startDate: "2026-04-01",
    endDate: "2026-04-01",
    startTime: "08:00",
    startLocationId: "kochi",
    startLocationName: "Kochi",
    services: emptyServices(),
    roadLegs: [leg(40, 60)],
    returnLeg: leg(40, 60),
  });
  check("returnJourney is populated", draft.returnJourney !== undefined);
  check("return travel is available", draft.returnJourney?.travelAvailable === true);
  check("a return travel block exists in some day", draft.days.some((d) => d.blocks.some((bl) => bl.type === "travel" && bl.title.startsWith("Return to"))));
  check("trip is feasible (short trip, everything resolved)", draft.feasible === true);
}

// ===========================================================================
console.log("=== 7. Return deadline missed ===");
{
  const a = stop("a", "Far Stop", { nights: 0, overnight: false, visitMinutes: 60, lat: 1, lng: 1 });
  const draft = generateItinerary({
    stops: [a],
    startDate: "2026-04-10",
    endDate: "2026-04-10",
    startTime: "08:00",
    returnDeadline: "09:30",
    startLocationId: "kochi",
    startLocationName: "Kochi",
    services: emptyServices(),
    roadLegs: [leg(40, 60)],
    returnLeg: leg(40, 120),
  });
  check("trip reported infeasible", draft.feasible === false);
  check("a scheduleWarnings entry mentions the deadline", (draft.scheduleWarnings ?? []).some((w) => w.includes("return deadline")));
  check("return journey itself flags withinDeadline=false", draft.returnJourney?.withinDeadline === false);
  check("nothing dropped — the stop and its day are still present", draft.days.some((d) => d.destinationIds?.includes("a")));
}

// ===========================================================================
console.log("=== 8. Unavailable road-leg information ===");
{
  const a = stop("a", "Reachable", { nights: 0, overnight: false, visitMinutes: 60, lat: 1, lng: 1 });
  const b = stop("b", "Unreachable", { nights: 0, overnight: false, visitMinutes: 60, lat: 2, lng: 2 });
  const draft = generateItinerary({
    stops: [a, b],
    startDate: "2026-05-01",
    endDate: "2026-05-01",
    startTime: "08:00",
    startLocationId: "kochi",
    startLocationName: "Kochi",
    services: emptyServices(),
    roadLegs: [leg(10, 20), unavailableLeg()],
  });
  check("the reachable stop is still scheduled normally", draft.days.some((d) => d.destinationIds?.includes("a")));
  check("the unreachable stop is NOT silently dropped", draft.days.some((d) => d.destinationIds?.includes("b")));
  const unreachableDay = draft.days.find((d) => d.destinationIds?.includes("b"));
  check("its block subtitle says travel time is unavailable, not a guess", !!unreachableDay?.blocks.some((bl) => bl.subtitle?.includes("unavailable")));
  check("its day carries a conflict explaining the route is missing", !!unreachableDay?.conflicts.some((c) => c.message.includes("route information is missing")));
  check("trip reported infeasible", draft.feasible === false);
}

// ===========================================================================
console.log("=== 9. Legacy trips without time fields ===");
{
  const a = stop("a", "Legacy Stop", { nights: 1, overnight: true, visitMinutes: undefined, lat: 1, lng: 1 });
  const draft = generateItinerary({
    stops: [a],
    startDate: "2026-06-01",
    endDate: "2026-06-03",
    // startTime/returnDeadline both omitted — a trip saved before Phase 2b.
    startLocationId: "kochi",
    startLocationName: "Kochi",
    services: emptyServices(),
    roadLegs: [leg(30, 45)],
  });
  check("generation does not crash and produces at least one day", draft.days.length > 0);
  check("a scheduleWarnings entry mentions the defaulted start time", (draft.scheduleWarnings ?? []).some((w) => w.includes("start time")));
  check("a scheduleWarnings entry mentions no return deadline, never a universal assumed one", (draft.scheduleWarnings ?? []).some((w) => w.includes("return deadline")));
  check("the stop's own missing-visit-duration warning is surfaced as an info conflict", draft.days.some((d) => d.conflicts.some((c) => c.level === "info" && c.message.includes("No visit duration"))));
}

// ===========================================================================
console.log("=== 10. Confirmed booking locks ===");
{
  const a = stop("a", "Locked Stop", { nights: 1, overnight: true, visitMinutes: 120, lat: 1, lng: 1 });
  let services = servicesWithHotelStay("a", "Locked Stop", "2026-07-01", "2026-07-02", 1);
  services = withMeal(services, 1, "a", "Locked Stop");
  services = withActivity(services, "a", "Locked Stop", "2026-07-01");
  const draft = generateItinerary({
    stops: [a],
    startDate: "2026-07-01",
    endDate: "2026-07-03",
    startTime: "08:00",
    startLocationId: "kochi",
    startLocationName: "Kochi",
    services,
    roadLegs: [leg(30, 45)],
  });
  const allBlocks = draft.days.flatMap((d) => d.blocks).filter((bl) => bl.type !== "free_time");
  check("at least one of every service-sourced block type was generated", ["travel", "check_in", "meal", "activity", "check_out"].every((t) => allBlocks.some((bl) => bl.type === t)), allBlocks.map((b) => b.type));
  check("every non-free-time block is locked", allBlocks.every((bl) => bl.locked === true));
}

// ===========================================================================
console.log("=== 11. Existing itinerary editing and regeneration ===");
{
  const a = stop("a", "First", { nights: 0, overnight: false, visitMinutes: 60, lat: 1, lng: 1 });
  const b = stop("b", "Second", { nights: 0, overnight: false, visitMinutes: 60, lat: 1.01, lng: 1.01 });
  const draft = generateItinerary({
    stops: [a, b],
    startDate: "2026-08-01",
    endDate: "2026-08-01",
    startTime: "08:00",
    startLocationId: "kochi",
    startLocationName: "Kochi",
    services: emptyServices(),
    roadLegs: [leg(5, 10), leg(3, 10)],
  });
  check("generatedStopOrder recovers BOTH destinations from a shared day", JSON.stringify(generatedStopOrder(draft)) === JSON.stringify(["a", "b"]), generatedStopOrder(draft));
  check("not stale against the same current order", !isItineraryOrderStale(draft, ["a", "b"]));
  check("stale once the current order changes", isItineraryOrderStale(draft, ["b", "a"]));

  const day = draft.days[0];
  const edited = recomputeDay({ ...day, blocks: day.blocks.filter((bl) => bl.type !== "activity") });
  check("recomputeDay still works on an engine-generated day", edited.conflicts !== undefined && Array.isArray(edited.blocks));
}

// ===========================================================================
console.log("=== 12. No unintended changes to hotel, meal and activity behavior ===");
{
  // Same nights-only day numbering a pure-overnight trip always had —
  // computeTripDayDates itself is untouched by Phase 2c, and meal-plan.ts/
  // activity-plan.ts/hotel-stays.ts are never imported or called from the
  // new generateItinerary logic.
  const a = stop("a", "A", { nights: 2, overnight: true });
  const b = stop("b", "B", { nights: 1, overnight: true });
  const dayDates = computeTripDayDates([a, b], "2026-09-01");
  check("day 1 is A", dayDates[0]?.date === "2026-09-01" && dayDates[0]?.destinationId === "a");
  check("day 2 is still A (2 nights)", dayDates[1]?.date === "2026-09-02" && dayDates[1]?.destinationId === "a");
  check("day 3 is B", dayDates[2]?.date === "2026-09-03" && dayDates[2]?.destinationId === "b");
  check("exactly 3 entries for a 2-night + 1-night trip, unchanged from before Phase 2c", dayDates.length === 3);
}

// ===========================================================================
console.log("=== 13. Phase 2c-fix: Add Block multi-destination selection ===");
{
  // 13.1 — a day containing two destinations: both must be visible to Add
  // Block, not just the day's legacy singular destinationId.
  {
    const a = stop("a", "Fort Kochi", { nights: 0, overnight: false, visitMinutes: 60, lat: 1, lng: 1 });
    const b = stop("b", "Mattancherry", { nights: 0, overnight: false, visitMinutes: 60, lat: 1.01, lng: 1.01 });
    const draft = generateItinerary({
      stops: [a, b],
      startDate: "2026-10-01",
      endDate: "2026-10-01",
      startTime: "09:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services: emptyServices(),
      roadLegs: [leg(5, 15), leg(3, 10)],
    });
    const day = draft.days[0];
    const destinationIds = day?.destinationIds ?? [];
    check("the shared day reports both destinations", destinationIds.length === 2 && destinationIds.includes("a") && destinationIds.includes("b"), destinationIds);
  }

  // 13.2 — a day-visit destination followed by an overnight destination on
  // the same day: Add Block must still see both.
  let dayVisitThenOvernightDraft: ReturnType<typeof generateItinerary>;
  {
    const a = stop("a", "Day Spot", { nights: 0, overnight: false, visitMinutes: 30, lat: 1, lng: 1 });
    const b = stop("b", "Night Spot", { nights: 1, overnight: true, visitMinutes: 60, lat: 1.01, lng: 1.01 });
    dayVisitThenOvernightDraft = generateItinerary({
      stops: [a, b],
      startDate: "2026-10-05",
      endDate: "2026-10-07",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services: emptyServices(),
      roadLegs: [leg(5, 10), leg(5, 10)],
    });
    const sharedDay = dayVisitThenOvernightDraft.days.find((d) => (d.destinationIds ?? []).length > 1);
    check("day-visit + overnight destination share a day", !!sharedDay, dayVisitThenOvernightDraft.days.map((d) => d.destinationIds));
    check("that shared day's destinationId is the day-visit (first-touched, legacy field)", sharedDay?.destinationId === "a");
    check("but destinationIds still includes the overnight destination too", !!sharedDay?.destinationIds?.includes("b"));
  }

  // 13.3 — the first destination (day-visit "a") has no catalogued
  // activities while the second ("b", the overnight stop) does: Add Block
  // must not arbitrarily show nothing just because "a" is first.
  {
    const services = withActivity(emptyServices(), "b", "Night Spot", "2026-10-06");
    const results = findAvailableActivitiesForAddBlock(["a", "b"], services.activities.destinations, "2026-10-06", []);
    check("activity search finds content from the second destination, not just the first", results.length === 1, results);
    check("the found activity is correctly tagged with destination b, not a", results[0]?.destinationId === "b", results[0]);
  }

  // 13.4 — hidden-gem recommendations across multiple destinations: real
  // catalog data from two different destinations must both surface.
  {
    const munnarOnly = getHiddenGemsForDestination("munnar");
    const alleppeyOnly = getHiddenGemsForDestination("alleppey");
    const combined = ["munnar", "alleppey"].flatMap((id) => getHiddenGemsForDestination(id));
    check("munnar alone has catalogued gems", munnarOnly.length > 0, munnarOnly.length);
    check("alleppey alone has catalogued gems", alleppeyOnly.length > 0, alleppeyOnly.length);
    check(
      "searching both destinations returns gems from both, not just the first",
      combined.length === munnarOnly.length + alleppeyOnly.length && combined.some((g) => g.destinationId === "alleppey"),
      combined.map((g) => g.destinationId)
    );
  }

  // 13.5 — adding a block associates it with the destination it actually
  // came from, never defaulting to the day's first-touched destination.
  {
    const services = withActivity(emptyServices(), "b", "Night Spot", "2026-10-06");
    const results = findAvailableActivitiesForAddBlock(["a", "b"], services.activities.destinations, "2026-10-06", []);
    check("the activity-to-add is associated with its real destination (b), not the day's first destination (a)", results[0]?.destinationId === "b");
  }

  // 13.6 — editing an existing destination-specific block: each generated
  // block already carries its own correct destinationId (unaffected by
  // this fix, verified here as a regression guard).
  {
    const day = dayVisitThenOvernightDraft!.days.find((d) => (d.destinationIds ?? []).length > 1)!;
    const travelBlocks = day.blocks.filter((bl) => bl.type === "travel" && !bl.title.startsWith("Return to"));
    const destIdsOnBlocks = travelBlocks.map((bl) => bl.destinationId);
    check("each travel block carries its own arrival destination's id (not the day's shared first-touched one)", destIdsOnBlocks.includes("a") && destIdsOnBlocks.includes("b"), destIdsOnBlocks);
  }

  // 13.7 — meal filtering when legacy and calendar-based day indices
  // differ: a day-visit pushes the overnight stop's legacy dayIndex (1,
  // nights-only counting) out of sync with its real engine dayIndex (2,
  // since the day-visit occupies calendar day 1).
  {
    const a = stop("a", "Day Spot", { nights: 0, overnight: false, visitMinutes: 30, lat: 1, lng: 1 });
    const b = stop("b", "Night Spot", { nights: 1, overnight: true, visitMinutes: 60, lat: 1.01, lng: 1.01 });
    let services = withActivity(emptyServices(), "b", "Night Spot", "2026-11-02");
    services = withMeal(services, 1, "b", "Night Spot"); // legacy dayIndex 1 — b's only night.
    const draft = generateItinerary({
      stops: [a, b],
      startDate: "2026-11-01",
      endDate: "2026-11-03",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(5, 10), leg(900, 1200)], // long leg pushes b's arrival to day 2.
    });
    const bDay = draft.days.find((d) => d.stopSchedules?.some((s) => s.destinationId === "b"));
    check("legacy dayIndex (1) and the engine's real dayIndex for b's arrival actually diverge in this scenario", !!bDay && bDay.dayIndex !== 1, bDay?.dayIndex);

    const dateMap = legacyMealDateMap([a, b], draft.days);
    const availableOnBDay = bDay ? findAvailableMealsForAddBlock(services.restaurant.meals, bDay.destinationIds ?? [bDay.destinationId], bDay.date, dateMap, []) : [];
    check(
      "the meal still shows up on b's real arrival day despite the legacy/engine dayIndex mismatch",
      availableOnBDay.length === 1,
      { bDayIndex: bDay?.dayIndex, bDate: bDay?.date, dateMap: Array.from(dateMap.entries()) }
    );

    const naiveMatch = bDay ? services.restaurant.meals.filter((m) => m.dayIndex === bDay.dayIndex) : [];
    check("confirms the bug: naively comparing m.dayIndex === day.dayIndex would have missed it", naiveMatch.length === 0, naiveMatch);
  }

  // 13.8 — meal filtering when both numbering systems happen to agree (a
  // simple single-overnight-destination trip, no day-visits, no long
  // travel legs): must keep working exactly as before.
  {
    const a = stop("a", "Only Stop", { nights: 1, overnight: true, visitMinutes: 60, lat: 1, lng: 1 });
    let services = emptyServices();
    services = withMeal(services, 1, "a", "Only Stop");
    const draft = generateItinerary({
      stops: [a],
      startDate: "2026-11-10",
      endDate: "2026-11-12",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(20, 30)],
    });
    const day = draft.days.find((d) => d.stopSchedules?.some((s) => s.destinationId === "a"))!;
    check("legacy and engine dayIndex agree here", day.dayIndex === 1, day.dayIndex);
    const dateMap = legacyMealDateMap([a], draft.days);
    const available = findAvailableMealsForAddBlock(services.restaurant.meals, day.destinationIds ?? [day.destinationId], day.date, dateMap, []);
    check("meal still matches when both numbering systems agree", available.length === 1, available);
  }

  // 13.9 — a legacy single-destination itinerary: the fallback to
  // `[day.destinationId]` when `destinationIds` is absent/singleton must
  // behave exactly as the pre-fix single-destination code did.
  {
    const services = withActivity(emptyServices(), "a", "Only Stop", "2026-12-01");
    const singleDestResults = findAvailableActivitiesForAddBlock(["a"], services.activities.destinations, "2026-12-01", []);
    check("single-destination activity search still finds its own content", singleDestResults.length === 1 && singleDestResults[0]?.destinationId === "a", singleDestResults);

    const onlyStop = stop("a", "Only Stop", { nights: 1, overnight: true, visitMinutes: 60, lat: 1, lng: 1 });
    let mealServices = emptyServices();
    mealServices = withMeal(mealServices, 1, "a", "Only Stop");
    const mealDraft = generateItinerary({
      stops: [onlyStop],
      startDate: "2026-12-01",
      endDate: "2026-12-03",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services: mealServices,
      roadLegs: [leg(20, 30)],
    });
    const dateMap = legacyMealDateMap([onlyStop], mealDraft.days);
    const mealResults = findAvailableMealsForAddBlock(mealServices.restaurant.meals, ["a"], "2026-12-01", dateMap, []);
    check("single-destination meal search still finds its own confirmed meal", mealResults.length === 1, mealResults);
  }

  // 13.10 — preservation of confirmed and locked blocks: an activity/meal
  // already added to the day (tracked via existingActivitySourceIds /
  // existingMealSourceIds) must never be offered again, while a different
  // one at the same destination still shows.
  {
    const plan: DestinationActivityPlan = {
      destinationId: "a",
      destinationName: "Only Stop",
      status: "has_activities",
      activities: [
        { id: "act1", activityId: "cat1", name: "Already Added", imageUrl: "", date: "2026-12-05", startTime: "10:00", endTime: "12:00", durationHours: 2, participants: 2, pricingType: "per_person", unitPrice: 100, total: 200 },
        { id: "act2", activityId: "cat2", name: "Still Available", imageUrl: "", date: "2026-12-05", startTime: "14:00", endTime: "16:00", durationHours: 2, participants: 2, pricingType: "per_person", unitPrice: 100, total: 200 },
      ],
    };
    const results = findAvailableActivitiesForAddBlock(["a"], [plan], "2026-12-05", ["act1"]);
    check("the already-added activity is excluded", !results.some((r) => r.activity.id === "act1"));
    check("a different activity at the same destination is still offered", results.some((r) => r.activity.id === "act2"));

    const onlyStop2 = stop("a", "Only Stop", { nights: 1, overnight: true, visitMinutes: 60, lat: 1, lng: 1 });
    let mealServices = emptyServices();
    mealServices = withMeal(mealServices, 1, "a", "Only Stop");
    const mealDraft2 = generateItinerary({
      stops: [onlyStop2],
      startDate: "2026-12-05",
      endDate: "2026-12-07",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services: mealServices,
      roadLegs: [leg(20, 30)],
    });
    const dateMap = legacyMealDateMap([onlyStop2], mealDraft2.days);
    const excluded = findAvailableMealsForAddBlock(mealServices.restaurant.meals, ["a"], "2026-12-05", dateMap, ["1-lunch"]);
    check("an already-added confirmed meal is excluded from Add Block", excluded.length === 0, excluded);
  }
}

// ===========================================================================
console.log("=== 14. Phase 2e-b: confirmed meal placement anchored to real engine dates ===");
{
  // 14.1 — scenarios 1 & 7: a legacy single-stop trip (no startTime/
  // returnDeadline) where legacy and engine dates trivially agree — must
  // keep placing the meal exactly as before, and must leave the meal's own
  // restaurant/selections/total/planningMode/status completely untouched;
  // only its placement in the itinerary is this phase's concern.
  {
    const a = stop("a", "Only Stop", { nights: 1, overnight: true, visitMinutes: 60, lat: 1, lng: 1 });
    let services = emptyServices();
    services = withMeal(services, 1, "a", "Only Stop");
    const draft = generateItinerary({
      stops: [a],
      startDate: "2027-01-01",
      endDate: "2027-01-03",
      // startTime/returnDeadline omitted — a legacy trip saved before Phase 2b.
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(20, 30)],
    });
    const mealBlocks = draft.days.flatMap((d) => d.blocks).filter((bl) => bl.type === "meal");
    check("1/7. a legacy single-stop trip still places exactly one confirmed meal", mealBlocks.length === 1, mealBlocks);
    const mb = mealBlocks[0];
    const originalMeal = services.restaurant.meals[0];
    check("1/7. the placed meal's destination is correct", mb?.destinationId === "a");
    check("1/7. the placed meal preserves the restaurant as its subtitle", mb?.subtitle === originalMeal.restaurant?.name);
    check("1/7. the placed meal preserves the total as its price", mb?.price === originalMeal.total);
    check("1/7. the placed meal preserves the participant count", mb?.participants === originalMeal.participantCount);
    check(
      "1/7. the meal's own source record is unmodified by generation (status/selections/planningMode untouched)",
      originalMeal.status === "confirmed" && originalMeal.planningMode === "manual" && Array.isArray(originalMeal.selections) && originalMeal.selections.length === 0,
      originalMeal
    );
  }

  // 14.2 — scenarios 2/3/4: a day-visit followed by an overnight
  // destination, with a long travel leg pushing the overnight stop's real
  // arrival one calendar day later than the legacy nights-only numbering
  // assumed. Before this fix, the confirmed meal was placed on the WRONG
  // day and mislabeled with the day-visit's own destinationId.
  {
    const a = stop("a", "Day Spot", { nights: 0, overnight: false, visitMinutes: 30, lat: 1, lng: 1 });
    const b = stop("b", "Night Spot", { nights: 1, overnight: true, visitMinutes: 60, lat: 1.01, lng: 1.01 });
    let services = emptyServices();
    services = withMeal(services, 1, "b", "Night Spot"); // legacy dayIndex 1 — b's only night.
    const draft = generateItinerary({
      stops: [a, b],
      startDate: "2027-02-01",
      endDate: "2027-02-03",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(5, 10), leg(900, 1200)], // long leg pushes b's arrival to day 2.
    });
    const bDay = draft.days.find((d) => d.stopSchedules?.some((s) => s.destinationId === "b"));
    check("2/3. b's real arrival lands on a different calendar day than the trip start (the day-visit + long leg shift)", !!bDay && bDay.date !== "2027-02-01", bDay?.date);

    const mealBlocks = draft.days.flatMap((d) => d.blocks).filter((bl) => bl.type === "meal");
    check("4. exactly one confirmed meal block is generated (not misplaced and duplicated)", mealBlocks.length === 1, mealBlocks);
    check("4. the meal is placed on b's real arrival date, not the trip's start date", mealBlocks[0]?.date === bDay?.date, { placed: mealBlocks[0]?.date, real: bDay?.date });
    check("4. the meal is correctly attributed to destination b, never the day-visit a", mealBlocks[0]?.destinationId === "b", mealBlocks[0]);

    const dayOneBlocks = draft.days.find((d) => d.date === "2027-02-01")?.blocks ?? [];
    check("4. no meal block was placed on the day-visit's own day", !dayOneBlocks.some((bl) => bl.type === "meal"), dayOneBlocks);
  }

  // 14.3 — scenario 5: two single-night overnight stops with a long travel
  // leg between them, pushing the second stop's arrival an extra calendar
  // day beyond the legacy cursor's naive date range. Before this fix, the
  // second stop's confirmed meal matched no date in the (too-short) legacy
  // map at all and was silently dropped from the itinerary entirely.
  {
    const b = stop("b", "First Night", { nights: 1, overnight: true, visitMinutes: 60, lat: 1, lng: 1 });
    const c = stop("c", "Second Night", { nights: 1, overnight: true, visitMinutes: 60, lat: 2, lng: 2 });
    let services = emptyServices();
    services = withMeal(services, 1, "b", "First Night");
    services = withMeal(services, 2, "c", "Second Night"); // legacy dayIndex 2 — c's only night.
    const draft = generateItinerary({
      stops: [b, c],
      startDate: "2027-03-01",
      endDate: "2027-03-05",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(20, 30), leg(900, 1200)], // long b->c leg forces an extra transition day.
    });
    const cDay = draft.days.find((d) => d.stopSchedules?.some((s) => s.destinationId === "c"));
    check("5. c's real arrival lands beyond the naive 2-day window the legacy cursor would have assumed", !!cDay && cDay.date !== "2027-03-02", cDay?.date);

    const mealBlocks = draft.days.flatMap((d) => d.blocks).filter((bl) => bl.type === "meal");
    check("5. both confirmed meals are placed — b's is not lost and c's is no longer silently dropped", mealBlocks.length === 2, mealBlocks);
    check("5. b's meal is on b's real night", mealBlocks.some((bl) => bl.destinationId === "b" && bl.date === "2027-03-01"), mealBlocks);
    check("5. c's meal is on c's real (shifted) arrival date, not missing", mealBlocks.some((bl) => bl.destinationId === "c" && bl.date === cDay?.date), { mealBlocks, cDate: cDay?.date });
  }

  // 14.4 — scenario 6: a day-visit and an overnight destination arriving on
  // the SAME real calendar day. Before this fix, the meal-placement loop
  // ran once per arrival sharing that date, producing a duplicate block and
  // mislabeling one copy with the day-visit's own destinationId.
  {
    const a = stop("a", "Day Spot", { nights: 0, overnight: false, visitMinutes: 30, lat: 1, lng: 1 });
    const b = stop("b", "Night Spot", { nights: 1, overnight: true, visitMinutes: 60, lat: 1.01, lng: 1.01 });
    let services = emptyServices();
    services = withMeal(services, 1, "b", "Night Spot");
    const draft = generateItinerary({
      stops: [a, b],
      startDate: "2027-04-01",
      endDate: "2027-04-03",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(5, 10), leg(5, 10)], // both short legs — a and b share the same real day.
    });
    const sharedDay = draft.days.find((d) => (d.destinationIds ?? []).length > 1);
    check("6. a and b do share a single real calendar day in this fixture", !!sharedDay, draft.days.map((d) => ({ date: d.date, destinationIds: d.destinationIds })));

    const mealBlocks = sharedDay?.blocks.filter((bl) => bl.type === "meal") ?? [];
    check("6. exactly one meal block is generated for the shared day, never duplicated per arrival", mealBlocks.length === 1, mealBlocks);
    check("6. the single meal block is correctly attributed to b, not the day-visit a", mealBlocks[0]?.destinationId === "b", mealBlocks[0]);
    check("6. the day-visit's own travel block is still present (existing non-meal blocks unaffected)", (sharedDay?.blocks ?? []).some((bl) => bl.destinationId === "a"), sharedDay?.blocks);
  }
}

// ===========================================================================
console.log("=== 15. Phase 2e-e: confirmed meals on subsequent nights of a multi-night stay (b.stays) ===");
{
  // 15.1 — a single-night destination: unchanged baseline, arrivals-only.
  {
    const a = stop("a", "Only Stop", { nights: 1, overnight: true, visitMinutes: 60, lat: 1, lng: 1 });
    let services = emptyServices();
    services = withMeal(services, 1, "a", "Only Stop");
    const draft = generateItinerary({
      stops: [a],
      startDate: "2027-05-01",
      endDate: "2027-05-03",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(20, 30)],
    });
    const mealBlocks = draft.days.flatMap((d) => d.blocks).filter((bl) => bl.type === "meal");
    check("1. a single-night destination still places exactly one meal, on its arrival date", mealBlocks.length === 1 && mealBlocks[0]?.date === "2027-05-01" && mealBlocks[0]?.destinationId === "a", mealBlocks);
  }

  // 15.2 — a two-night destination: a meal confirmed for night 1 (arrival,
  // dayIndex 1) AND night 2 (dayIndex 2, previously silently dropped since
  // night 2 only ever appeared in the b.stays bucket, which had no
  // meal-matching code before this phase).
  {
    const a = stop("a", "Two Nights", { nights: 2, overnight: true, visitMinutes: 60, lat: 1, lng: 1 });
    let services = emptyServices();
    services = withMeal(services, 1, "a", "Two Nights");
    services = withMeal(services, 2, "a", "Two Nights");
    const draft = generateItinerary({
      stops: [a],
      startDate: "2027-05-10",
      endDate: "2027-05-13",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(20, 30)],
    });
    const mealBlocks = draft.days.flatMap((d) => d.blocks).filter((bl) => bl.type === "meal");
    check("2. both nights' meals are placed (previously only night 1 would appear)", mealBlocks.length === 2, mealBlocks);
    check("2. night 1's meal is on the arrival date, attributed to the right destination", mealBlocks.some((bl) => bl.date === "2027-05-10" && bl.destinationId === "a"), mealBlocks);
    check("2. night 2's meal is on arrival+1, attributed to the right destination (the fix under test)", mealBlocks.some((bl) => bl.date === "2027-05-11" && bl.destinationId === "a"), mealBlocks);
  }

  // 15.3 — a three-night destination: meals on all three nights.
  {
    const a = stop("a", "Three Nights", { nights: 3, overnight: true, visitMinutes: 60, lat: 1, lng: 1 });
    let services = emptyServices();
    services = withMeal(services, 1, "a", "Three Nights");
    services = withMeal(services, 2, "a", "Three Nights");
    services = withMeal(services, 3, "a", "Three Nights");
    const draft = generateItinerary({
      stops: [a],
      startDate: "2027-06-01",
      endDate: "2027-06-05",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(20, 30)],
    });
    const mealBlocks = draft.days.flatMap((d) => d.blocks).filter((bl) => bl.type === "meal");
    check("3. all three nights' meals are placed", mealBlocks.length === 3, mealBlocks);
    check("3. each meal lands on its own distinct, correctly-offset calendar date", new Set(mealBlocks.map((bl) => bl.date)).size === 3 && mealBlocks.every((bl) => ["2027-06-01", "2027-06-02", "2027-06-03"].includes(bl.date)), mealBlocks.map((bl) => bl.date));
    check("3. every meal is attributed to the same destination", mealBlocks.every((bl) => bl.destinationId === "a"));
  }

  // 15.4 — meals on arrival AND a subsequent night, using DIFFERENT meal
  // types, both present simultaneously with neither one lost or duplicated.
  {
    const a = stop("a", "Two Nights", { nights: 2, overnight: true, visitMinutes: 60, lat: 1, lng: 1 });
    let services = emptyServices();
    services = withMeal(services, 1, "a", "Two Nights", "breakfast");
    services = withMeal(services, 2, "a", "Two Nights", "dinner");
    const draft = generateItinerary({
      stops: [a],
      startDate: "2027-06-10",
      endDate: "2027-06-13",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(20, 30)],
    });
    const mealBlocks = draft.days.flatMap((d) => d.blocks).filter((bl) => bl.type === "meal");
    check("4. both meal types across both nights are present", mealBlocks.length === 2, mealBlocks);
    check("4. the arrival-day breakfast is placed correctly", mealBlocks.some((bl) => bl.date === "2027-06-10" && bl.title === "Breakfast"), mealBlocks);
    check("4. the subsequent-night dinner is placed correctly", mealBlocks.some((bl) => bl.date === "2027-06-11" && bl.title === "Dinner"), mealBlocks);
  }

  // 15.5 — a day-visit sharing a calendar date with an overnight
  // destination's ARRIVAL (re-affirming Phase 2e-b's existing guard still
  // holds after extracting pushConfirmedMealBlocks), combined with a
  // SEPARATE confirmed meal on that overnight stop's second night (the
  // b.stays bucket). Note: two destinations can never share a date that
  // falls within another stop's later nights in this engine (stops are
  // strictly sequential — nothing else is "visited" mid-stay), so the
  // meaningful same-day collision is always on an arrival day; this test
  // verifies that guard and the new stays-bucket placement both hold
  // together in the same generated trip without interfering.
  {
    const a = stop("a", "Day Spot", { nights: 0, overnight: false, visitMinutes: 30, lat: 1, lng: 1 });
    const b = stop("b", "Night Spot", { nights: 2, overnight: true, visitMinutes: 60, lat: 1.01, lng: 1.01 });
    let services = emptyServices();
    services = withMeal(services, 1, "b", "Night Spot"); // b's arrival night — shares a's day.
    services = withMeal(services, 2, "b", "Night Spot"); // b's second night — stays bucket.
    const draft = generateItinerary({
      stops: [a, b],
      startDate: "2027-07-01",
      endDate: "2027-07-05",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(5, 10), leg(5, 10)], // both short legs — a and b share the same real arrival day.
    });
    const sharedDay = draft.days.find((d) => (d.destinationIds ?? []).length > 1);
    check("5. a and b do share a single real calendar day in this fixture", !!sharedDay, draft.days.map((d) => ({ date: d.date, destinationIds: d.destinationIds })));
    const mealBlocks = draft.days.flatMap((d) => d.blocks).filter((bl) => bl.type === "meal");
    check("5. exactly two meal blocks total — the shared-day arrival meal, and the second night's — neither lost nor duplicated", mealBlocks.length === 2, mealBlocks);
    check("5. the shared-day meal is attributed to b, never the day-visit a", mealBlocks.some((bl) => bl.date === sharedDay?.date && bl.destinationId === "b"), mealBlocks);
    check("5. the second night's meal is attributed to b, on the following date", mealBlocks.some((bl) => bl.destinationId === "b" && bl.date !== sharedDay?.date), mealBlocks);
  }

  // 15.6 — day visit followed by an overnight destination: a day-visit
  // contributes zero dayIndex slots (computeTripDays only emits entries for
  // overnight stops' nights — a day-visit can't have a confirmed meal of
  // its own under this data model at all), so the meaningful check is that
  // the day-visit's own presence/processing in the arrivals loop doesn't
  // disturb the FOLLOWING overnight stop's own dayIndex numbering or its
  // b.stays-bucket meal placement.
  {
    const a = stop("a", "Day Spot", { nights: 0, overnight: false, visitMinutes: 30, lat: 1, lng: 1 });
    const b = stop("b", "Night Spot", { nights: 2, overnight: true, visitMinutes: 60, lat: 1.02, lng: 1.02 });
    let services = emptyServices();
    services = withMeal(services, 1, "b", "Night Spot"); // b's arrival night — dayIndex 1, since the day-visit contributes none.
    services = withMeal(services, 2, "b", "Night Spot"); // b's second night — stays bucket.
    const draft = generateItinerary({
      stops: [a, b],
      startDate: "2027-08-01",
      endDate: "2027-08-05",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(900, 1200), leg(5, 10)], // long a leg pushes b's arrival a day later, away from a.
    });
    const mealBlocks = draft.days.flatMap((d) => d.blocks).filter((bl) => bl.type === "meal");
    check("6. both of b's confirmed meals are placed, unaffected by the preceding day-visit", mealBlocks.length === 2, mealBlocks);
    check("6. b's two nights are on two distinct consecutive dates, both attributed to b", mealBlocks.filter((bl) => bl.destinationId === "b").length === 2 && new Set(mealBlocks.map((bl) => bl.date)).size === 2, mealBlocks);
    check("6. no meal block was placed under the day-visit's own destinationId", !mealBlocks.some((bl) => bl.destinationId === "a"), mealBlocks);
  }

  // 15.7 — a destination revisited later in the trip: two separate visits
  // to the same destinationId, each with its own confirmed meal at a
  // different dayIndex.
  //
  // IMPORTANT — this test surfaced a genuine PRE-EXISTING limitation, not
  // introduced or fixed by Phase 2e-e: `buildLegacyMealDateMap`'s
  // `realArrivalDateByDestination` parameter is a `Map<destinationId,
  // date>` (see its call site's `new Map(datedStops.map((s) => [s.id,
  // s.date]))`), so when the SAME destinationId appears twice in `stops`,
  // the map construction keeps only the LAST occurrence's date — both
  // visits' nights then resolve to that same (later) date instead of each
  // visit's own real arrival date. This bug already existed in Phase 2e-b's
  // own `legacyMealDateMap`/`buildLegacyMealDateMap`, predates this phase's
  // b.stays fix entirely, and is explicitly out of scope here (the task
  // instructs not to modify `buildLegacyMealDateMap()` in this phase). This
  // test documents the CURRENT, verified behavior — both meals are still
  // placed (not lost or crashed), but on the same date — rather than
  // asserting something false. See the Phase 2e-e final report.
  {
    const a1 = stop("a", "Munnar", { nights: 1, overnight: true, visitMinutes: 60, lat: 1, lng: 1 });
    const c = stop("c", "Thekkady", { nights: 1, overnight: true, visitMinutes: 60, lat: 2, lng: 2 });
    const a2 = stop("a", "Munnar", { nights: 1, overnight: true, visitMinutes: 60, lat: 1, lng: 1 }); // revisited later.
    let services = emptyServices();
    services = withMeal(services, 1, "a", "Munnar"); // first visit's night.
    services = withMeal(services, 3, "a", "Munnar"); // second visit's night (legacy dayIndex 3 — after c's dayIndex 2).
    const draft = generateItinerary({
      stops: [a1, c, a2],
      startDate: "2027-09-01",
      endDate: "2027-09-06",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(20, 30), leg(20, 30), leg(20, 30)],
    });
    const mealBlocks = draft.days.flatMap((d) => d.blocks).filter((bl) => bl.type === "meal" && bl.destinationId === "a");
    check("7. both of Munnar's visits still produce a meal block each (neither lost)", mealBlocks.length === 2, mealBlocks);
    check(
      "7. KNOWN PRE-EXISTING LIMITATION (not introduced/fixed by Phase 2e-e): both visits currently collapse onto the SAME date, since buildLegacyMealDateMap's destinationId-keyed arrival map can't distinguish repeat visits",
      mealBlocks.every((bl) => bl.date === mealBlocks[0]?.date),
      mealBlocks.map((bl) => bl.date)
    );
  }

  // 15.8 — a meal whose destinationId does not match the stop being
  // iterated must never be placed under that stop, even on a date that
  // falls within a multi-night stay's own b.stays window.
  {
    const b = stop("b", "Night Spot", { nights: 3, overnight: true, visitMinutes: 60, lat: 1, lng: 1 });
    let services = emptyServices();
    // dayIndex 2 maps (positionally) to b's second night, but this meal's
    // destinationId belongs to no stop in this trip at all.
    services = withMeal(services, 2, "orphan", "Nowhere");
    const draft = generateItinerary({
      stops: [b],
      startDate: "2027-10-01",
      endDate: "2027-10-05",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(20, 30)],
    });
    const mealBlocks = draft.days.flatMap((d) => d.blocks).filter((bl) => bl.type === "meal");
    check("8. a meal whose destinationId matches no stop is never placed anywhere, even on a date within a stay window", mealBlocks.length === 0, mealBlocks);
  }

  // 15.9 — confirmed meal data is never mutated by generation, including a
  // meal placed via the new b.stays path.
  {
    const a = stop("a", "Two Nights", { nights: 2, overnight: true, visitMinutes: 60, lat: 1, lng: 1 });
    let services = emptyServices();
    services = withMeal(services, 2, "a", "Two Nights");
    const before = JSON.stringify(services.restaurant.meals[0]);
    generateItinerary({
      stops: [a],
      startDate: "2027-11-01",
      endDate: "2027-11-04",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(20, 30)],
    });
    check("9. the confirmed meal's own record is byte-for-byte unchanged after generation", JSON.stringify(services.restaurant.meals[0]) === before, services.restaurant.meals[0]);
  }

  // 15.10 — no duplicate meal blocks: for a multi-night stay with a
  // confirmed meal on every night, the total block count across the whole
  // itinerary must equal exactly the number of confirmed meals.
  {
    const a = stop("a", "Three Nights", { nights: 3, overnight: true, visitMinutes: 60, lat: 1, lng: 1 });
    let services = emptyServices();
    services = withMeal(services, 1, "a", "Three Nights", "breakfast");
    services = withMeal(services, 1, "a", "Three Nights", "dinner");
    services = withMeal(services, 2, "a", "Three Nights", "breakfast");
    services = withMeal(services, 3, "a", "Three Nights", "breakfast");
    const draft = generateItinerary({
      stops: [a],
      startDate: "2027-12-01",
      endDate: "2027-12-05",
      startTime: "08:00",
      startLocationId: "kochi",
      startLocationName: "Kochi",
      services,
      roadLegs: [leg(20, 30)],
    });
    const mealBlocks = draft.days.flatMap((d) => d.blocks).filter((bl) => bl.type === "meal");
    check("10. exactly 4 meal blocks exist — one per confirmed meal, none duplicated", mealBlocks.length === 4, mealBlocks);
    check(
      "10. each (date, mealType) combination appears exactly once",
      new Set(mealBlocks.map((bl) => `${bl.date}-${bl.title}`)).size === mealBlocks.length,
      mealBlocks.map((bl) => `${bl.date}-${bl.title}`)
    );
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
