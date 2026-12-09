"use client";

import { useEffect, useState } from "react";
import {
  DestinationStopSummary,
  ParticipantBreakdownEntry,
  getBasicsSummary,
  getDestinationsSummary,
} from "./listing-draft";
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
  dateRangeLabel: string;
  routeLabel: string;
  /** Overnight destinations only (nights > 0), in route order — the source
   *  of truth for which stops the Hotel flow needs to walk through. */
  stops: DestinationStopSummary[];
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
  dateRangeLabel: "",
  routeLabel: "",
  stops: [],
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
    setContext({
      tripName: basics?.tripName ?? "",
      passengerCount: basics?.participantCount ?? 0,
      isIndividual: basics?.tripType === "individual",
      participantBreakdown: basics?.participantBreakdown ?? [],
      startDate: basics?.startDate ?? "",
      endDate: basics?.endDate ?? "",
      dateRangeLabel:
        basics?.startDate && basics?.endDate
          ? formatDateRange(basics.startDate, basics.endDate)
          : "",
      routeLabel: destinations?.routeLabel ?? "",
      stops: destinations?.stops ?? [],
      startLocationId: destinations?.startLocationId ?? "",
      startLocationName: destinations?.startLocationName ?? "",
      startLocationLat: destinations?.startLocationLat,
      startLocationLng: destinations?.startLocationLng,
      ready: true,
    });
  }, []);

  return context;
}
