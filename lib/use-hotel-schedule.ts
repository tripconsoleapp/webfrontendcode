"use client";

import { useEffect, useState } from "react";
import { useTripContext } from "./use-trip-context";
import { getServicesDraft } from "./listing-draft";
import { computeHotelStayDates, HotelScheduleResult } from "./hotel-stays";

export interface HotelScheduleState {
  /** True until the engine-backed schedule for the CURRENT trip context has
   *  resolved. `useTripContext()` itself stays synchronous (Phase 2d
   *  requirement) — this hook layers its own async fetch on top of it,
   *  rather than making trip context itself asynchronous. */
  loading: boolean;
  result: HotelScheduleResult | null;
}

/** Shared by the Hotel and Activities screens (Phase 2d) so each doesn't
 *  independently reimplement the same engine call. Still issues its own
 *  route fetch per mount — it does not cache across navigations — so Hotel
 *  and Activities each performs one request; see hotel-stays.ts's own doc
 *  comment on computeHotelStayDates for why the two are never assumed to
 *  be identical. */
export function useHotelSchedule(): HotelScheduleState {
  const trip = useTripContext();
  const [state, setState] = useState<HotelScheduleState>({ loading: true, result: null });

  useEffect(() => {
    if (!trip.ready) return;
    let cancelled = false;
    const controller = new AbortController();

    computeHotelStayDates({
      allStops: trip.allStops,
      tripStartDate: trip.startDate,
      tripEndDate: trip.endDate,
      startTime: trip.startTime,
      returnDeadline: trip.returnDeadline,
      startLocationId: trip.startLocationId,
      startLocationName: trip.startLocationName,
      startLocationLat: trip.startLocationLat,
      startLocationLng: trip.startLocationLng,
      services: getServicesDraft(),
      signal: controller.signal,
    })
      .then((result) => {
        if (!cancelled) setState({ loading: false, result });
      })
      .catch((err) => {
        if ((err as Error)?.name === "AbortError") return;
        if (!cancelled) setState({ loading: false, result: null });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [trip.ready, trip.allStops, trip.startDate, trip.endDate, trip.startTime, trip.returnDeadline, trip.startLocationId, trip.startLocationName, trip.startLocationLat, trip.startLocationLng]);

  return state;
}
