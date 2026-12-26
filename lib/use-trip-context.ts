"use client";

import { useEffect, useState } from "react";
import {
  DestinationStopSummary,
  ParticipantBreakdownEntry,
  getBasicsSummary,
  getDestinationsSummary,
} from "./listing-draft";
import { mealDayStops } from "./meal-plan";
import { formatDateRange } from "./mock-trips";

export interface TripContext {
  tripName: string;
  passengerCount: number;
  /** True only for the "individual" trip type — KSRTC is never offered
   *  regardless of passenger count in that case, since it's always 1. */
  isIndividual: boolean;
  participantBreakdown: ParticipantBreakdownEntry[];
  startDate: string;
  endDate: string;
  /** "HH:MM" — optional and additive (Phase 2b), straight from
   *  BasicsSummary.startTime/returnDeadline. Undefined for any draft saved
   *  before Phase 2b, or when the organizer never set one — a consumer
   *  must treat that as "no confirmed value", never invent one. These map
   *  directly onto lib/trip-schedule.ts's TripScheduleInput.startTime /
   *  .returnDeadline, the only two fields of that input Trip Basics is
   *  responsible for; `nextDayResumeTime` is a distinct, separately
   *  configured value that Trip Basics does not collect. */
  startTime?: string;
  returnDeadline?: string;
  dateRangeLabel: string;
  routeLabel: string;
  /** Overnight destinations only (nights > 0), in route order — the source
   *  of truth for which stops the Hotel flow (and today, the itinerary/meal/
   *  activity day generators) need to walk through. `DestinationsSummary.stops`
   *  itself now also holds day-visit destinations (Phase 1 of the duration/
   *  visit-time rework — see destinations-flow.tsx), so this filters back
   *  down to overnight-only here, keeping every existing consumer's input
   *  exactly as it was before that change. */
  stops: DestinationStopSummary[];
  /** Every destination, including day-visits (`nights === 0`) — Phase 2c.
   *  The Itinerary flow uses this (not `stops` above) so day-visit
   *  destinations actually appear in the generated itinerary; Hotel,
   *  Restaurant and Activity keep reading `stops` unchanged, since
   *  accommodation/meal/activity planning still only applies to overnight
   *  stops. Same underlying array as `stops`, just unfiltered. */
  allStops: DestinationStopSummary[];
  /** Where activities can be planned: the overnight stops, or every stop
   *  when the route has none (a one-day trip). */
  activityStops: DestinationStopSummary[];
  /** The stops behind the meal days — see `mealDayStops`. */
  mealStops: DestinationStopSummary[];
  startLocationId: string;
  startLocationName: string;
  /** Optional and additive (Phase C.1) — undefined for an older draft or a
   *  start that was never geocoded. Lets the Itinerary step fetch a real
   *  OSRM leg for the first transfer instead of requiring the start to be
   *  one of the fixed KERALA_LOCATIONS catalog entries. */
  startLocationLat?: number;
  startLocationLng?: number;
  /** False until the client-only sessionStorage read has run. Screens that
   *  depend on passengerCount for capacity math should treat a not-ready
   *  context as "still loading" rather than "zero passengers". */
  ready: boolean;
}

const EMPTY: TripContext = {
  tripName: "",
  passengerCount: 0,
  isIndividual: false,
  participantBreakdown: [],
  startDate: "",
  endDate: "",
  startTime: undefined,
  returnDeadline: undefined,
  dateRangeLabel: "",
  routeLabel: "",
  stops: [],
  allStops: [],
  activityStops: [],
  mealStops: [],
  startLocationId: "",
  startLocationName: "",
  startLocationLat: undefined,
  startLocationLng: undefined,
  ready: false,
};

/** Real trip context (group size, dates, route) written by Basics and
 *  Destinations into the shared listingDraft — never fabricated here. */
export function useTripContext(): TripContext {
  const [context, setContext] = useState<TripContext>(EMPTY);

  useEffect(() => {
    const basics = getBasicsSummary();
    const destinations = getDestinationsSummary();
    const allStops = destinations?.stops ?? [];
    const overnightStops = allStops.filter((s) => s.nights > 0);
    setContext({
      tripName: basics?.tripName ?? "",
      passengerCount: basics?.participantCount ?? 0,
      isIndividual: basics?.tripType === "individual",
      participantBreakdown: basics?.participantBreakdown ?? [],
      startDate: basics?.startDate ?? "",
      endDate: basics?.endDate ?? "",
      startTime: basics?.startTime,
      returnDeadline: basics?.returnDeadline,
      dateRangeLabel:
        basics?.startDate && basics?.endDate
          ? formatDateRange(basics.startDate, basics.endDate)
          : "",
      routeLabel: destinations?.routeLabel ?? "",
      stops: overnightStops,
      allStops,
      activityStops: overnightStops.length > 0 ? overnightStops : allStops,
      mealStops: mealDayStops(allStops),
      startLocationId: destinations?.startLocationId ?? "",
      startLocationName: destinations?.startLocationName ?? "",
      startLocationLat: destinations?.startLocationLat,
      startLocationLng: destinations?.startLocationLng,
      ready: true,
    });
  }, []);

  return context;
}
