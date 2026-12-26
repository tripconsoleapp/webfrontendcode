"use client";

import { useMemo } from "react";
import { Users, MapPin, CalendarDays } from "lucide-react";
import { formatRupees, computeEstimate } from "@/lib/plan/estimate";
import { deriveItinerary } from "@/lib/plan/itinerary";
import { useTripDraft } from "@/lib/plan/trip-draft";
import { TRIP_TYPE_LABELS } from "@/lib/plan/types";

/**
 * Live summary bar shown on every /plan page after the landing step.
 * Reads straight from TripDraftContext, so it updates automatically as
 * the user adds places, sets dates, or changes group size — no page
 * needs to pass it props.
 */
export function StickySummaryBar() {
  const { draft } = useTripDraft();

  const tripTypeLabel = draft.tripType ? TRIP_TYPE_LABELS[draft.tripType] : "Trip";
  const placesCount = draft.cart.length;
  const days = draft.roughDays;
  const groupTotal = draft.group.total;

  const hasServices =
    draft.services.stays.length > 0 || draft.services.vehicles.length > 0 || draft.services.meals.length > 0;
  const estimateRange = useMemo(() => {
    if (!hasServices) return null;
    const itinerary = deriveItinerary(draft);
    if (!itinerary) return null;
    const estimate = computeEstimate(draft, itinerary);
    if (estimate.groupTotal === 0) return null;
    return estimate;
  }, [draft, hasServices]);

  return (
    <div className="sticky top-0 z-40 border-b border-navy/10 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center gap-6 overflow-x-auto px-4 py-3 text-sm sm:px-6">
        <span className="shrink-0 font-semibold text-navy">{tripTypeLabel}</span>

        <span className="flex shrink-0 items-center gap-1.5 text-text-grey tabular-nums">
          <MapPin size={15} />
          {placesCount} {placesCount === 1 ? "place" : "places"}
        </span>

        <span className="flex shrink-0 items-center gap-1.5 text-text-grey tabular-nums">
          <CalendarDays size={15} />
          {days ? `${days} ${days === 1 ? "day" : "days"}` : "Days not set"}
        </span>

        {groupTotal > 0 && (
          <span className="flex shrink-0 items-center gap-1.5 text-text-grey tabular-nums">
            <Users size={15} />
            {groupTotal} {groupTotal === 1 ? "traveller" : "travellers"}
          </span>
        )}

        {estimateRange && (
          <span className="flex shrink-0 items-center gap-1.5 font-medium text-navy tabular-nums">
            {formatRupees(estimateRange.perHeadLow)} – {formatRupees(estimateRange.perHeadHigh)} / head
          </span>
        )}
      </div>
    </div>
  );
}
