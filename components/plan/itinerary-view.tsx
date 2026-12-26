"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowLeft, Moon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getDestination } from "@/lib/plan/data";
import { deriveItinerary } from "@/lib/plan/itinerary";
import { useTripDraft } from "@/lib/plan/trip-draft";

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

export function ItineraryView() {
  const { draft } = useTripDraft();
  const itinerary = useMemo(() => deriveItinerary(draft), [draft]);

  if (!itinerary) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <Link href="/plan/details" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
          <ArrowLeft size={15} />
          Back to details
        </Link>
        <h1 className="mt-4 text-2xl font-semibold text-navy">Itinerary</h1>
        <p className="mt-4 text-base text-text-grey">
          There&apos;s nothing to plan yet — go back and add a few places first.
        </p>
      </main>
    );
  }

  const { days, nights, warnings } = itinerary;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link href="/plan/details" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
        <ArrowLeft size={15} />
        Back to details
      </Link>

      <h1 className="mt-4 text-2xl font-semibold text-navy">Itinerary</h1>
      <p className="mt-2 max-w-prose text-base text-text-grey">
        This is an estimated day-by-day grouping based on what&apos;s in your cart — not a
        confirmed schedule. You&apos;ll choose stays and transport against it next.
      </p>

      {warnings.length > 0 && (
        <div className="mt-4 flex flex-col gap-1.5 rounded-xl bg-orange/10 px-4 py-3">
          {warnings.map((warning) => (
            <p key={warning} className="text-sm text-navy">
              {warning}
            </p>
          ))}
        </div>
      )}

      <div className="mt-8 flex flex-col">
        {days.map((day, i) => {
          const destinationNames = Array.from(
            new Set(day.places.map((p) => getDestination(p.destinationId)?.name).filter(Boolean))
          );
          const night = nights[i];

          return (
            <div key={day.dayIndex}>
              <div className="border-l-2 border-navy/15 pl-5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-text-grey">
                    Day {day.dayIndex + 1}
                  </span>
                  {day.date && <span className="text-sm text-text-grey tabular-nums">{formatDate(day.date)}</span>}
                </div>

                {day.places.length === 0 ? (
                  <p className="mt-1.5 text-sm text-text-grey">No places planned — a free day.</p>
                ) : (
                  <>
                    <p className="mt-1.5 text-base text-navy">
                      {day.places.map((p) => p.name).join(" → ")}
                    </p>
                    {destinationNames.length > 0 && (
                      <p className="mt-1 text-sm text-text-grey">{destinationNames.join(", ")}</p>
                    )}
                  </>
                )}
              </div>

              {night && (
                <div className="my-2 flex items-center gap-2 border-l-2 border-navy/15 pb-2 pl-5">
                  <Moon size={14} className="shrink-0 text-text-grey" />
                  <Badge variant={night.type === "home" ? "navy-outline" : "mint"} className="normal-case tracking-normal">
                    {NIGHT_LABEL[night.type]}
                  </Badge>
                  {night.areaDestinationId && (
                    <span className="text-sm text-text-grey">{getDestination(night.areaDestinationId)?.name}</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Link
        href="/plan/services"
        className="mt-8 flex w-full items-center justify-center rounded-full bg-navy px-6 py-3 text-base font-medium text-white hover:bg-navy/90"
      >
        Continue to stays & transport
      </Link>
    </main>
  );
}
