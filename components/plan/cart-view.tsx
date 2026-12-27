"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Minus, Plus, X, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDestination, getPlaces } from "@/lib/plan/data";
import { plural } from "@/lib/plan/format";
import {
  daysNeeded,
  findFarLegs,
  legsFor,
  orderPlacesNearestNeighbor,
} from "@/lib/plan/route";
import { useTripDraft } from "@/lib/plan/trip-draft";

const PlanMap = dynamic(() => import("@/components/plan/plan-map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-[20px] border border-navy/10 bg-navy/5 text-sm text-text-grey">
      Loading map…
    </div>
  ),
});

export function CartView() {
  const { draft, isHydrated, removePlace, setRoughDays } = useTripDraft();
  const [keepRegionConfirm, setKeepRegionConfirm] = useState(false);

  const cartPlaces = useMemo(() => getPlaces(draft.cart), [draft.cart]);
  const ordered = useMemo(() => orderPlacesNearestNeighbor(cartPlaces, null), [cartPlaces]);
  const legs = useMemo(() => legsFor(ordered), [ordered]);
  const suggestedDays = useMemo(() => daysNeeded(cartPlaces, legs), [cartPlaces, legs]);
  const farLegs = useMemo(() => findFarLegs(legs, draft.tripType), [legs, draft.tripType]);

  const chosenDays = draft.roughDays;
  const daysDiffer = chosenDays !== null && chosenDays !== suggestedDays;

  function keepOneRegion() {
    if (cartPlaces.length === 0) return;
    const first = cartPlaces[0];
    const firstDestination = getDestination(first.destinationId);
    if (!firstDestination) return;
    for (const place of cartPlaces) {
      const destination = getDestination(place.destinationId);
      if (destination && destination.region !== firstDestination.region) {
        removePlace(place.id);
      }
    }
    setKeepRegionConfirm(false);
  }

  if (!isHydrated) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="h-7 w-48 animate-pulse rounded bg-navy/10" />
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="h-[420px] animate-pulse rounded-[20px] bg-navy/5 lg:h-[560px]" />
          <div className="flex flex-col gap-3">
            <div className="h-24 animate-pulse rounded-xl bg-navy/5" />
            <div className="h-16 animate-pulse rounded-xl bg-navy/5" />
            <div className="h-16 animate-pulse rounded-xl bg-navy/5" />
          </div>
        </div>
      </main>
    );
  }

  if (cartPlaces.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <p className="text-text-grey">Nothing in the trip yet.</p>
        <Link
          href="/plan/explore"
          className="mt-3 inline-block font-medium text-navy underline underline-offset-2"
        >
          Go explore places
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold text-navy">Your trip so far</h1>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="h-[420px] lg:h-[560px]">
          <PlanMap places={ordered} />
        </div>

        <div className="flex flex-col">
          <div className="border border-navy/10 px-5 py-4">
            <p className="text-sm text-navy tabular-nums">
              {cartPlaces.length} {cartPlaces.length === 1 ? "place needs" : "places need"} about{" "}
              {suggestedDays} {suggestedDays === 1 ? "day" : "days"}.{" "}
              {chosenDays !== null && <>You chose {chosenDays}.</>}
            </p>
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setRoughDays(Math.max(1, (chosenDays ?? suggestedDays) - 1))}
                aria-label="Fewer days"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-navy/20 text-navy hover:bg-navy/5"
              >
                <Minus size={14} />
              </button>
              <span className="w-6 text-center text-sm font-semibold tabular-nums text-navy">
                {chosenDays ?? suggestedDays}
              </span>
              <button
                type="button"
                onClick={() => setRoughDays((chosenDays ?? suggestedDays) + 1)}
                aria-label="More days"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-navy/20 text-navy hover:bg-navy/5"
              >
                <Plus size={14} />
              </button>

              {daysDiffer && (
                <Button variant="outline" size="sm" onClick={() => setRoughDays(suggestedDays)}>
                  Use {plural(suggestedDays, "day")}
                </Button>
              )}
            </div>
          </div>

          <ol className="mt-4 flex flex-col">
            {ordered.map((place, index) => {
              const leg = legs[index - 1];
              return (
                <li key={place.id}>
                  {leg && (
                    <div className="py-1.5 pl-3 text-xs text-text-grey tabular-nums">
                      {Math.round(leg.distanceKm)} km · about {leg.driveHours.toFixed(1)}h drive
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3 border-b border-navy/10 py-3 last:border-b-0">
                    <span className="flex items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white tabular-nums">
                        {index + 1}
                      </span>
                      <span className="text-sm font-medium text-navy">{place.name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => removePlace(place.id)}
                      aria-label={`Remove ${place.name}`}
                      className="text-text-grey hover:text-orange"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>

          {farLegs.length > 0 && (
            <div className="mt-4 border border-orange/30 bg-orange/5 px-5 py-4">
              <p className="flex items-center gap-2 text-sm font-medium text-navy">
                <AlertTriangle size={16} className="shrink-0 text-orange" />
                {farLegs.length === 1 ? "One leg" : `${farLegs.length} legs`} may need more than a day&apos;s
                drive together.
              </p>
              <p className="mt-1 text-xs text-text-grey tabular-nums">
                {farLegs[0].from.name} → {farLegs[0].to.name}: about {farLegs[0].driveHours.toFixed(1)}h
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRoughDays((chosenDays ?? suggestedDays) + 1)}
                >
                  Add a day
                </Button>
                {!keepRegionConfirm ? (
                  <Button variant="outline" size="sm" onClick={() => setKeepRegionConfirm(true)}>
                    Keep one region
                  </Button>
                ) : (
                  <span className="flex items-center gap-2 text-sm text-navy">
                    Remove places outside {getDestination(cartPlaces[0].destinationId)?.region ?? "that"} region?
                    <Button variant="accent" size="sm" onClick={keepOneRegion}>
                      Yes, remove
                    </Button>
                    <button
                      type="button"
                      onClick={() => setKeepRegionConfirm(false)}
                      className="text-xs text-text-grey underline-offset-2 hover:underline"
                    >
                      Cancel
                    </button>
                  </span>
                )}
                <Link href="/plan/explore?mode=destination">
                  <Button variant="outline" size="sm">
                    Add an overnight stop
                  </Button>
                </Link>
              </div>
            </div>
          )}

          <Link
            href="/plan/details"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-orange px-6 py-3 text-base font-medium text-white transition-colors hover:bg-orange/90"
          >
            Continue to trip details
          </Link>
        </div>
      </div>
    </main>
  );
}
