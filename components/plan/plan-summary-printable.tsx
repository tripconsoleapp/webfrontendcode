"use client";

import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { getDestination } from "@/lib/plan/data";
import { computeEstimate, formatRupees } from "@/lib/plan/estimate";
import { deriveItinerary } from "@/lib/plan/itinerary";
import { TRIP_TYPE_LABELS, type TripDraft } from "@/lib/plan/types";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return `${WEEKDAY_LABELS[d.getDay()]}, ${MONTH_LABELS[d.getMonth()]} ${d.getDate()}`;
}

const NIGHT_LABEL: Record<"stay" | "overnight" | "home", string> = {
  stay: "Stay overnight",
  overnight: "Overnight travel",
  home: "Free / home",
};

/**
 * Read-only itinerary + estimate rendering shared by /plan/share (a live
 * preview of what gets shared) and /plan/shared (what the recipient
 * actually sees). Pure function of a TripDraft — no editing controls.
 */
export function PlanSummaryPrintable({ draft }: { draft: TripDraft }) {
  const itinerary = useMemo(() => deriveItinerary(draft), [draft]);

  if (!itinerary) {
    return <p className="text-base text-text-grey">Nothing has been planned yet.</p>;
  }

  const estimate = computeEstimate(draft, itinerary);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-semibold text-navy">
            {draft.tripType ? TRIP_TYPE_LABELS[draft.tripType] : "Trip"} plan
          </h2>
          <Badge variant="orange" className="normal-case tracking-normal">Estimate</Badge>
        </div>
        <p className="mt-1 text-sm tabular-nums text-text-grey">
          {draft.cart.length} places · {itinerary.days.length} {itinerary.days.length === 1 ? "day" : "days"} ·{" "}
          {draft.group.total} {draft.group.total === 1 ? "traveller" : "travellers"}
        </p>
      </div>

      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-text-grey">Itinerary</h3>
        <div className="mt-3 flex flex-col">
          {itinerary.days.map((day, i) => {
            const night = itinerary.nights[i];
            return (
              <div key={day.dayIndex} className="border-b border-navy/10 py-3 last:border-b-0">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-xs font-semibold uppercase tracking-wide text-text-grey">
                    Day {day.dayIndex + 1}
                  </span>
                  {day.date && <span className="text-sm tabular-nums text-text-grey">{formatDate(day.date)}</span>}
                </div>
                <p className="mt-1 text-sm text-navy">
                  {day.places.length > 0 ? day.places.map((p) => p.name).join(" → ") : "Free day"}
                </p>
                {night && (
                  <p className="mt-1 text-xs text-text-grey">
                    {NIGHT_LABEL[night.type]}
                    {night.areaDestinationId && ` — ${getDestination(night.areaDestinationId)?.name}`}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-text-grey">Cost estimate</h3>
        <div className="mt-3 flex flex-col gap-1.5 text-sm">
          <div className="flex justify-between text-navy"><span>Stay</span><span className="tabular-nums">{formatRupees(estimate.stayTotal)}</span></div>
          <div className="flex justify-between text-navy"><span>Vehicle</span><span className="tabular-nums">{formatRupees(estimate.vehicleTotal)}</span></div>
          <div className="flex justify-between text-navy"><span>Meals</span><span className="tabular-nums">{formatRupees(estimate.mealsTotal)}</span></div>
          <div className="flex justify-between text-navy"><span>Activities</span><span className="tabular-nums">{formatRupees(estimate.activitiesTotal)}</span></div>
          <div className="mt-2 flex justify-between border-t-2 border-navy/20 pt-2 text-base font-semibold text-navy">
            <span>Total (range)</span>
            <span className="tabular-nums">{formatRupees(estimate.rangeLow)} – {formatRupees(estimate.rangeHigh)}</span>
          </div>
          {estimate.groupTotal > 0 && (
            <div className="flex justify-between text-text-grey">
              <span>Per head</span>
              <span className="tabular-nums">{formatRupees(estimate.perHeadLow)} – {formatRupees(estimate.perHeadHigh)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
