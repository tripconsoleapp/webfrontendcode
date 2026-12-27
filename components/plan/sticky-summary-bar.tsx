"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatRupees, computeEstimate } from "@/lib/plan/estimate";
import { getEffectiveItinerary } from "@/lib/plan/itinerary";
import { getPlaces } from "@/lib/plan/data";
import { getPlaceImage, THEME_VISUALS } from "@/lib/plan/images";
import { useTripDraft } from "@/lib/plan/trip-draft";
import { TRIP_TYPE_LABELS } from "@/lib/plan/types";

function DaysMeter({ days }: { days: number | null }) {
  const filled = days ? Math.min(days, 7) : 0;
  return (
    <span className="flex items-center gap-1.5 font-body text-sm text-white/80 tabular-nums">
      <CalendarDays size={14} />
      <span className="flex items-center gap-0.5">
        {Array.from({ length: 7 }).map((_, i) => (
          <span key={i} className={cn("h-3 w-1 rounded-full", i < filled ? "bg-mint" : "bg-white/20")} />
        ))}
      </span>
      {days ? `${days}${days > 7 ? "+" : ""} ${days === 1 ? "day" : "days"}` : "Days not set"}
    </span>
  );
}

interface StickySummaryBarProps {
  /** Shows an orange "Continue" pill on the right when set — omitted on
   *  every page except /plan/explore, so existing pages keep their
   *  unchanged behaviour. */
  continueHref?: string;
  continueLabel?: string;
}

/**
 * Live summary bar shown on every /plan page after the landing step.
 * Reads straight from TripDraftContext, so it updates automatically as
 * the user adds places, sets dates, or changes group size — no page
 * needs to pass it props.
 */
export function StickySummaryBar({ continueHref, continueLabel = "Continue" }: StickySummaryBarProps) {
  const { draft, isHydrated } = useTripDraft();

  const tripTypeLabel = draft.tripType ? TRIP_TYPE_LABELS[draft.tripType] : "Trip";
  const placesCount = draft.cart.length;
  const days = draft.roughDays;
  const groupTotal = draft.group.total;
  const thumbnailPlaces = useMemo(() => getPlaces(draft.cart.slice(0, 4)), [draft.cart]);

  const hasServices =
    draft.services.stays.length > 0 || draft.services.vehicles.length > 0 || draft.services.meals.length > 0;
  const estimateRange = useMemo(() => {
    if (!hasServices) return null;
    const itinerary = getEffectiveItinerary(draft);
    if (!itinerary) return null;
    const estimate = computeEstimate(draft, itinerary);
    if (estimate.groupTotal === 0) return null;
    return estimate;
  }, [draft, hasServices]);

  if (!isHydrated) {
    return (
      <div className="sticky top-0 z-40 h-14 border-b border-white/10 bg-navy">
        <div className="mx-auto flex h-full max-w-6xl items-center gap-3 px-4 sm:px-6">
          <div className="h-4 w-40 animate-pulse rounded bg-white/15" />
        </div>
      </div>
    );
  }

  return (
    <div className="sticky top-0 z-40 h-14 border-b border-white/10 bg-navy">
      <div className="mx-auto flex h-full max-w-6xl items-center gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-5 overflow-x-auto">
          <span className="shrink-0 font-body text-sm font-semibold text-white">{tripTypeLabel}</span>

          <span className="flex shrink-0 items-center gap-2">
            {thumbnailPlaces.length > 0 && (
              <span className="flex -space-x-2">
                {thumbnailPlaces.map((place) => {
                  const img = getPlaceImage(place.id);
                  const visual = THEME_VISUALS[place.themes[0]];
                  return img ? (
                    <span key={place.id} className="relative h-6 w-6 overflow-hidden rounded-full border-2 border-navy">
                      <Image src={img} alt={place.name} fill sizes="24px" className="object-cover" />
                    </span>
                  ) : (
                    <span
                      key={place.id}
                      className={cn("h-6 w-6 rounded-full border-2 border-navy", visual.tintBg)}
                      aria-hidden="true"
                    />
                  );
                })}
              </span>
            )}
            <span className="font-body text-sm text-white/80 tabular-nums">
              {placesCount} {placesCount === 1 ? "place" : "places"}
            </span>
          </span>

          <DaysMeter days={days} />

          {groupTotal > 0 && (
            <span className="shrink-0 font-body text-sm text-white/80 tabular-nums">
              {groupTotal} {groupTotal === 1 ? "traveller" : "travellers"}
            </span>
          )}

          {estimateRange && (
            <span className="shrink-0 font-body text-sm font-medium text-white tabular-nums">
              {formatRupees(estimateRange.perHeadLow)} – {formatRupees(estimateRange.perHeadHigh)} / head
            </span>
          )}
        </div>

        {continueHref && (
          placesCount > 0 ? (
            <Link
              href={continueHref}
              className="shrink-0 rounded-full bg-orange px-5 py-2 font-body text-sm font-semibold text-white transition-colors hover:bg-orange/90"
            >
              {continueLabel}
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="shrink-0 cursor-not-allowed rounded-full bg-white/10 px-5 py-2 font-body text-sm font-semibold text-white/50"
            >
              Add a place to continue
            </span>
          )
        )}
      </div>
    </div>
  );
}
