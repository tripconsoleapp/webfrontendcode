/**
 * Isolated regression script for lib/trip-schedule.ts, following the same
 * no-test-runner convention as lib/map-planner-handoff.test.ts (see that
 * file's header comment for why).
 *
 * Run with (from the project root):
 *   npx tsc lib/trip-schedule.ts lib/trip-schedule.test.ts lib/routing.ts --outDir <scratch>/trip-schedule-test-build --module commonjs --target es2020 --esModuleInterop --skipLibCheck
 *   node <scratch>/trip-schedule-test-build/lib/trip-schedule.test.js
 */

import {
  computeTripSchedule,
  TripScheduleInput,
  TripScheduleStopInput,
  DEFAULT_VISIT_MINUTES,
  DEFAULT_START_TIME,
  DEFAULT_NEXT_DAY_RESUME_TIME,
} from "./trip-schedule";
import { RouteLeg } from "./routing";

let passed = 0;
let failed = 0;

function check(label: string, condition: boolean, detail?: unknown) {
  if (condition) {
    passed++;
    console.log(`  PASS: ${label}`);
  } else {
    failed++;
    console.log(`  FAIL: ${label}${detail !== undefined ? ` -- ${JSON.stringify(detail)}` : ""}`);
  }
}

const KOCHI = { lat: 9.9312, lng: 76.2673 };
const MUNNAR = { lat: 10.0889, lng: 77.0595 };

function leg(durationMin: number, distanceKm: number): RouteLeg {
  return { status: "ok", from: KOCHI, to: MUNNAR, lat: MUNNAR.lat, lng: MUNNAR.lng, coordinates: [], distanceKm, durationMin };
}

function unavailableLeg(): RouteLeg {
  return { status: "unavailable", from: KOCHI, to: MUNNAR, reason: "simulated — no road route" };
}

function stop(overrides: Partial<TripScheduleStopInput> & { id: string; name: string }): TripScheduleStopInput {
  return { lat: MUNNAR.lat, lng: MUNNAR.lng, visitMinutes: 120, visitMinutesIsEstimate: false, overnight: false, nights: 0, ...overrides };
}

console.log("=== 1. One destination within one day ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-01-10",
    tripEndDate: "2026-01-10",
    stops: [stop({ id: "munnar", name: "Munnar", visitMinutes: 120 })],
    roadLegs: [leg(90, 130)],
    returnLeg: leg(90, 130),
  };
  const schedule = computeTripSchedule(input);
  const s = schedule.stops[0];
  check("status ok", schedule.status === "ok", schedule.status);
  check("arrival 09:30", s.arrivalTime === "09:30", s.arrivalTime);
  check("visit end / departure 11:30", s.departureTime === "11:30", s.departureTime);
  check("scheduled on trip start date", s.date === "2026-01-10", s.date);
  check("stop status scheduled", s.status === "scheduled", s.status);
  check("return arrives back same day", schedule.returnJourney.arrivalDate === "2026-01-10", schedule.returnJourney);
  check("return within trip dates", schedule.returnJourney.withinTripDates === true, schedule.returnJourney);
  check("no return deadline given -> withinDeadline null", schedule.returnJourney.withinDeadline === null, schedule.returnJourney);
  check("trip-level warning about defaulted start time", schedule.warnings.some((w) => w.includes(DEFAULT_START_TIME)), schedule.warnings);
  check("feasible", schedule.feasible === true);
}

console.log("=== 2. Multiple short destinations within one day ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-01-10",
    tripEndDate: "2026-01-12",
    startTime: "08:00",
    stops: [
      stop({ id: "a", name: "Stop A", visitMinutes: 60 }),
      stop({ id: "b", name: "Stop B", visitMinutes: 60 }),
      stop({ id: "c", name: "Stop C", visitMinutes: 60 }),
    ],
    roadLegs: [leg(30, 10), leg(30, 10), leg(30, 10)],
    returnLeg: leg(30, 10),
  };
  const schedule = computeTripSchedule(input);
  check("all 3 stops present, in original order", schedule.stops.map((s) => s.id).join(",") === "a,b,c", schedule.stops.map((s) => s.id));
  check("all land on day 1", schedule.stops.every((s) => s.date === "2026-01-10"), schedule.stops.map((s) => s.date));
  check("single day grouping with 3 stops", schedule.days.length === 1 && schedule.days[0].stopIds.length === 3, schedule.days);
  check("day index is 1 (calendar day, not night count)", schedule.days[0].dayIndex === 1, schedule.days[0]);
  check("last departure 12:30", schedule.stops[2].departureTime === "12:30", schedule.stops[2].departureTime);
  check("feasible", schedule.feasible === true);
}

console.log("=== 3. Multiple destinations that exceed the available time ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-01-10",
    tripEndDate: "2026-01-10",
    startTime: "08:00",
    stops: [
      stop({ id: "long1", name: "Long Stop 1", visitMinutes: 600 }),
      stop({ id: "long2", name: "Long Stop 2", visitMinutes: 600 }),
    ],
    roadLegs: [leg(60, 50), leg(60, 50)],
    returnLeg: leg(60, 50),
  };
  const schedule = computeTripSchedule(input);
  check("nothing dropped — both stops still present", schedule.stops.length === 2, schedule.stops.length);
  check("order preserved even though infeasible", schedule.stops.map((s) => s.id).join(",") === "long1,long2");
  check("first stop still fits", schedule.stops[0].status === "scheduled", schedule.stops[0]);
  check("second stop flagged, not dropped or silently moved", schedule.stops[1].status === "exceeds_trip_dates", schedule.stops[1]);
  check("second stop's arrival date is still reported honestly (same day)", schedule.stops[1].date === "2026-01-10", schedule.stops[1].date);
  check("but its visit wouldn't finish until the next day — exactly why it's flagged", schedule.stops[1].warnings.some((w) => w.includes("2026-01-11")), schedule.stops[1].warnings);
  check("overall infeasible", schedule.status === "infeasible" && schedule.feasible === false);
}

console.log("=== 4. A destination that cannot fit before the return deadline ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-01-10",
    tripEndDate: "2026-01-10",
    startTime: "08:00",
    returnDeadline: "18:00",
    stops: [stop({ id: "far", name: "Far Stop", visitMinutes: 120 })],
    roadLegs: [leg(60, 40)],
    returnLeg: leg(600, 400),
  };
  const schedule = computeTripSchedule(input);
  check("the stop itself still fits fine", schedule.stops[0].status === "scheduled", schedule.stops[0]);
  check("return arrives same day but late", schedule.returnJourney.arrivalTime === "21:00", schedule.returnJourney.arrivalTime);
  check("return within trip dates (just not the deadline)", schedule.returnJourney.withinTripDates === true);
  check("return flagged as missing the deadline", schedule.returnJourney.withinDeadline === false, schedule.returnJourney);
  check("trip-level warning mentions the deadline", schedule.warnings.some((w) => w.includes("18:00")), schedule.warnings);
  check("overall infeasible because of the deadline alone", schedule.feasible === false);
}

console.log("=== 5. Overnight and day-visit destinations together ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-01-10",
    tripEndDate: "2026-01-13",
    startTime: "08:00",
    stops: [
      stop({ id: "dayvisit", name: "Day Visit Spot", overnight: false, nights: 0, visitMinutes: 120 }),
      stop({ id: "overnight", name: "Overnight Spot", overnight: true, nights: 2, visitMinutes: 90 }),
    ],
    roadLegs: [leg(60, 50), leg(60, 50)],
    returnLeg: leg(60, 50),
  };
  const schedule = computeTripSchedule(input);
  const overnightStop = schedule.stops.find((s) => s.id === "overnight")!;
  check("overnight stop still scheduled same calendar day as the day-visit stop", overnightStop.date === "2026-01-10", overnightStop.date);
  check("overnight flag passed through unchanged", overnightStop.overnight === true);
  check("nights value passed through for display, unused for dating", overnightStop.nights === 2);
  check("day-visit stop has overnight=false, nights=0", schedule.stops[0].overnight === false && schedule.stops[0].nights === 0);
  check("only ONE day produced, not nights+1 days", schedule.days.length === 1, schedule.days);
}

console.log("=== 6. Missing route data ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-01-10",
    tripEndDate: "2026-01-12",
    startTime: "08:00",
    stops: [
      stop({ id: "ok-stop", name: "OK Stop", visitMinutes: 60 }),
      stop({ id: "broken-stop", name: "Broken Stop", visitMinutes: 60 }),
    ],
    roadLegs: [leg(30, 10), unavailableLeg()],
    returnLeg: leg(30, 10),
  };
  const schedule = computeTripSchedule(input);
  check("first stop scheduled normally", schedule.stops[0].status === "scheduled", schedule.stops[0]);
  check("second stop marked unscheduled, not guessed", schedule.stops[1].status === "unscheduled_missing_route", schedule.stops[1]);
  check("second stop has null date/times rather than invented ones", schedule.stops[1].date === null && schedule.stops[1].arrivalTime === null, schedule.stops[1]);
  check("second stop travel reported unavailable, not zero", schedule.stops[1].travel.available === false && schedule.stops[1].travel.durationMin === null, schedule.stops[1].travel);
  check("return journey also unresolved (chain broken upstream)", schedule.returnJourney.arrivalTime === null, schedule.returnJourney);
  check("totals flagged incomplete", schedule.totals.travelDataComplete === false);
  check("overall infeasible", schedule.feasible === false);
}

console.log("=== 7. Missing visit duration in a legacy trip ===");
{
  const legacyStop: TripScheduleStopInput = { id: "legacy", name: "Legacy Stop", lat: MUNNAR.lat, lng: MUNNAR.lng, overnight: false, nights: 0 };
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-01-10",
    tripEndDate: "2026-01-10",
    startTime: "08:00",
    stops: [legacyStop],
    roadLegs: [leg(60, 40)],
    returnLeg: leg(60, 40),
  };
  const schedule = computeTripSchedule(input);
  const s = schedule.stops[0];
  check("falls back to DEFAULT_VISIT_MINUTES", s.visitMinutes === DEFAULT_VISIT_MINUTES, s.visitMinutes);
  check("reported as an estimate", s.visitMinutesIsEstimate === true);
  check("per-stop warning mentions the default", s.warnings.some((w) => w.includes(String(DEFAULT_VISIT_MINUTES))), s.warnings);
  check("still schedules fine otherwise", s.status === "scheduled");
}

console.log("=== 8. Return journey included in the feasibility calculation ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-01-10",
    tripEndDate: "2026-01-10",
    startTime: "08:00",
    stops: [stop({ id: "fine", name: "Fine Stop", visitMinutes: 120 })],
    roadLegs: [leg(30, 20)],
    returnLeg: leg(1500, 900), // 25 hours — deliberately rolls the return past tripEndDate
  };
  const schedule = computeTripSchedule(input);
  check("the only stop is perfectly fine on its own", schedule.stops[0].status === "scheduled");
  check("but the return journey rolls past the trip's last day", schedule.returnJourney.withinTripDates === false, schedule.returnJourney);
  check("trip-level warning explains why", schedule.warnings.some((w) => w.includes("return journey")), schedule.warnings);
  check("overall infeasible solely because of the return leg", schedule.feasible === false);
}

console.log("=== 9. Trip dates are never silently exceeded/extended ===");
{
  // Reuses scenario 3's overloaded trip — the point here is specifically
  // that tripEndDate itself is untouched and every stop is still reported,
  // never dropped or silently rescheduled earlier to make it "fit".
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-01-10",
    tripEndDate: "2026-01-10",
    startTime: "08:00",
    stops: [
      stop({ id: "s1", name: "S1", visitMinutes: 600 }),
      stop({ id: "s2", name: "S2", visitMinutes: 600 }),
      stop({ id: "s3", name: "S3", visitMinutes: 600 }),
    ],
    roadLegs: [leg(30, 10), leg(30, 10), leg(30, 10)],
    returnLeg: leg(30, 10),
  };
  const schedule = computeTripSchedule(input);
  check("no stop was removed", schedule.stops.length === 3, schedule.stops.length);
  check("order is exactly the input order", schedule.stops.map((s) => s.id).join(",") === "s1,s2,s3");
  check("each overflowing stop is individually flagged", schedule.stops.filter((s) => s.status === "exceeds_trip_dates").length >= 1, schedule.stops.map((s) => s.status));
  check("warnings name the actual trip end date, not a moved one", schedule.stops.some((s) => s.warnings.some((w) => w.includes("2026-01-10"))), schedule.stops.map((s) => s.warnings));
}

// ---------------------------------------------------------------------
// Phase 2a-fix — the overnight state transition
// ---------------------------------------------------------------------

console.log("=== 10. One overnight stop followed by a destination on the next day ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-04-01",
    tripEndDate: "2026-04-03",
    startTime: "08:00",
    nextDayResumeTime: "09:00",
    stops: [
      stop({ id: "stopA", name: "Stop A", overnight: true, nights: 1, visitMinutes: 480 }),
      stop({ id: "stopB", name: "Stop B", visitMinutes: 60 }),
    ],
    roadLegs: [leg(120, 100), leg(30, 20)],
    returnLeg: leg(30, 20),
  };
  const schedule = computeTripSchedule(input);
  const a = schedule.stops[0];
  const b = schedule.stops[1];
  check("Stop A visits 10:00-18:00 on day 1, matching the example", a.arrivalTime === "10:00" && a.visitEndTime === "18:00" && a.date === "2026-04-01", a);
  check("Stop A's departure is day 2 at the configured resume time, not day 1 at 18:00", a.departureDate === "2026-04-02" && a.departureTime === "09:00", a);
  check("Stop B's travel begins from that day-2 departure, not day 1", b.date === "2026-04-02" && b.arrivalTime === "09:30", b);
  check("feasible", schedule.feasible === true);
}

console.log("=== 11. Two nights at one destination ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-04-01",
    tripEndDate: "2026-04-05",
    startTime: "08:00",
    nextDayResumeTime: "09:00",
    stops: [
      stop({ id: "stopA", name: "Stop A", overnight: true, nights: 2, visitMinutes: 120 }),
      stop({ id: "stopB", name: "Stop B", visitMinutes: 60 }),
    ],
    roadLegs: [leg(60, 50), leg(30, 20)],
    returnLeg: leg(30, 20),
  };
  const schedule = computeTripSchedule(input);
  const a = schedule.stops[0];
  const b = schedule.stops[1];
  check("Stop A visited on day 1", a.date === "2026-04-01", a.date);
  check("Stop A's departure is 2 calendar days later (nights=2), not 1", a.departureDate === "2026-04-03", a.departureDate);
  check("Stop B scheduled on day 3, not day 2", b.date === "2026-04-03", b.date);
}

console.log("=== 12. Two consecutive overnight destinations ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-04-01",
    tripEndDate: "2026-04-05",
    startTime: "08:00",
    nextDayResumeTime: "09:00",
    stops: [
      stop({ id: "stopA", name: "Stop A", overnight: true, nights: 1, visitMinutes: 120 }),
      stop({ id: "stopB", name: "Stop B", overnight: true, nights: 1, visitMinutes: 90 }),
      stop({ id: "stopC", name: "Stop C", visitMinutes: 60 }),
    ],
    roadLegs: [leg(60, 50), leg(30, 20), leg(30, 20)],
    returnLeg: leg(30, 20),
  };
  const schedule = computeTripSchedule(input);
  const [a, b, c] = schedule.stops;
  check("Stop A on day 1", a.date === "2026-04-01", a.date);
  check("Stop B on day 2 — not colliding with Stop A's night", b.date === "2026-04-02", b.date);
  check("Stop C on day 3 — not colliding with Stop B's night either", c.date === "2026-04-03", c.date);
  check("each stop's own overnight flag is preserved", a.overnight === true && b.overnight === true && c.overnight === false);
}

console.log("=== 13. Final overnight stop followed by the return journey ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-04-01",
    tripEndDate: "2026-04-02",
    startTime: "08:00",
    nextDayResumeTime: "09:00",
    stops: [stop({ id: "stopA", name: "Stop A", overnight: true, nights: 1, visitMinutes: 120 })],
    roadLegs: [leg(60, 50)],
    returnLeg: leg(60, 50),
  };
  const schedule = computeTripSchedule(input);
  const rj = schedule.returnJourney;
  check("return departs day 2 at the resume time, not day 1 at visit-end", rj.departureDate === "2026-04-02" && rj.departureTime === "09:00", rj);
  check("return arrives day 2, within trip dates", rj.arrivalDate === "2026-04-02" && rj.withinTripDates === true, rj);
  check("feasible", schedule.feasible === true);
}

console.log("=== 14. Multiple day visits after an overnight transition ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-04-01",
    tripEndDate: "2026-04-05",
    startTime: "08:00",
    nextDayResumeTime: "09:00",
    stops: [
      stop({ id: "stopA", name: "Stop A", overnight: true, nights: 1, visitMinutes: 120 }),
      stop({ id: "stopB", name: "Stop B", visitMinutes: 60 }),
      stop({ id: "stopC", name: "Stop C", visitMinutes: 60 }),
      stop({ id: "stopD", name: "Stop D", visitMinutes: 60 }),
    ],
    roadLegs: [leg(60, 50), leg(30, 20), leg(30, 20), leg(30, 20)],
    returnLeg: leg(30, 20),
  };
  const schedule = computeTripSchedule(input);
  check("Stop A alone on day 1", schedule.days.find((d) => d.date === "2026-04-01")?.stopIds.join(",") === "stopA", schedule.days);
  check("B, C, D all share day 2, in order, after the overnight transition", schedule.days.find((d) => d.date === "2026-04-02")?.stopIds.join(",") === "stopB,stopC,stopD", schedule.days);
  check("only 2 days total — no day left empty, no extra day invented", schedule.days.length === 2, schedule.days);
}

console.log("=== 15. Missing resume-time input uses the flagged default ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-04-01",
    tripEndDate: "2026-04-03",
    startTime: "08:00",
    // nextDayResumeTime deliberately omitted
    stops: [
      stop({ id: "stopA", name: "Stop A", overnight: true, nights: 1, visitMinutes: 120 }),
      stop({ id: "stopB", name: "Stop B", visitMinutes: 60 }),
    ],
    roadLegs: [leg(60, 50), leg(30, 20)],
    returnLeg: leg(30, 20),
  };
  const schedule = computeTripSchedule(input);
  const a = schedule.stops[0];
  check("departure time falls back to DEFAULT_NEXT_DAY_RESUME_TIME", a.departureTime === DEFAULT_NEXT_DAY_RESUME_TIME, a.departureTime);
  check("the default is flagged as a warning on the overnight stop itself", a.warnings.some((w) => w.includes(DEFAULT_NEXT_DAY_RESUME_TIME)), a.warnings);
}

console.log("=== 16. Overnight transition exceeding the selected trip dates ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-04-01",
    tripEndDate: "2026-04-01", // 1-day trip
    startTime: "08:00",
    nextDayResumeTime: "09:00",
    stops: [
      stop({ id: "stopA", name: "Stop A", overnight: true, nights: 1, visitMinutes: 60 }),
      stop({ id: "stopB", name: "Stop B", visitMinutes: 60 }),
    ],
    roadLegs: [leg(30, 20), leg(30, 20)],
    returnLeg: leg(30, 20),
  };
  const schedule = computeTripSchedule(input);
  const a = schedule.stops[0];
  const b = schedule.stops[1];
  check("Stop A's own visit still fits within the 1-day trip", a.status === "scheduled" && a.date === "2026-04-01", a);
  check("Stop B is pushed to day 2 purely by the overnight transition, and flagged", b.date === "2026-04-02" && b.status === "exceeds_trip_dates", b);
  check("nothing dropped, tripEndDate never moved", schedule.stops.length === 2 && schedule.feasible === false);
}

console.log("=== 17. Return deadline exceeded after an overnight stay ===");
{
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-04-01",
    tripEndDate: "2026-04-02",
    startTime: "08:00",
    nextDayResumeTime: "09:00",
    returnDeadline: "10:00",
    stops: [stop({ id: "stopA", name: "Stop A", overnight: true, nights: 1, visitMinutes: 120 })],
    roadLegs: [leg(30, 20)],
    returnLeg: leg(90, 60),
  };
  const schedule = computeTripSchedule(input);
  const rj = schedule.returnJourney;
  check("return departs day 2 at the resume time", rj.departureDate === "2026-04-02" && rj.departureTime === "09:00", rj);
  check("return arrives within trip dates but after the deadline", rj.withinTripDates === true && rj.withinDeadline === false, rj);
  check("infeasible because of the deadline, not a dropped/moved date", schedule.feasible === false);
}

console.log("=== 18. Legacy stops without explicit overnight information ===");
{
  // A caller mapping a pre-overnight-field destination would coerce a
  // missing `overnight` to false — simulated directly here, with a leftover
  // `nights` value that must now be ignored since overnight is false.
  const input: TripScheduleInput = {
    startLocation: { name: "Kochi", ...KOCHI },
    tripStartDate: "2026-04-01",
    tripEndDate: "2026-04-01",
    startTime: "08:00",
    stops: [
      stop({ id: "legacy", name: "Legacy Stop", overnight: false, nights: 2, visitMinutes: 60 }),
      stop({ id: "next", name: "Next Stop", visitMinutes: 60 }),
    ],
    roadLegs: [leg(30, 20), leg(30, 20)],
    returnLeg: leg(30, 20),
  };
  const schedule = computeTripSchedule(input);
  const [legacyStop, next] = schedule.stops;
  check("no overnight transition applied when overnight is false, regardless of leftover nights", legacyStop.departureDate === legacyStop.date, legacyStop);
  check("next stop continues same-day, exactly as pre-fix behavior", next.date === "2026-04-01", next.date);
  check("both fit the 1-day trip with no transition inserted", schedule.feasible === true);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exitCode = 1;
}
