"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CounterInput } from "@/components/ui/counter-input";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { getRushAdvisories, type RushAdvisory } from "@/lib/plan/rush";
import { useTripDraft } from "@/lib/plan/trip-draft";
import type { Place } from "@/lib/plan/types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function tripLengthDays(startDate: string | null, endDate: string | null): number | null {
  if (!startDate || !endDate) return null;
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  const diff = Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
  return diff >= 0 ? diff + 1 : null;
}

export function DetailsView() {
  const {
    draft,
    isHydrated,
    setStartDate,
    setEndDate,
    setGroup,
    setStartLocation,
    setReturnToStart,
    setRoughDays,
    addPlace,
    removePlace,
  } = useTripDraft();
  const [dateError, setDateError] = useState<string | null>(null);

  const lengthDays = useMemo(
    () => tripLengthDays(draft.startDate, draft.endDate),
    [draft.startDate, draft.endDate]
  );

  const rushAdvisories = useMemo(() => getRushAdvisories(draft), [draft]);

  function swapInstead(advisory: RushAdvisory, alternative: Place) {
    for (const placeId of advisory.cartPlaceIds) removePlace(placeId);
    addPlace(alternative.id);
  }

  function handleStartDate(value: string) {
    setStartDate(value || null);
    if (draft.endDate && value && value > draft.endDate) {
      setDateError("End date can't be before the start date.");
    } else {
      setDateError(null);
      const days = tripLengthDays(value || null, draft.endDate);
      if (days !== null) setRoughDays(days);
    }
  }

  function handleEndDate(value: string) {
    if (draft.startDate && value && value < draft.startDate) {
      setDateError("End date can't be before the start date.");
      return;
    }
    setDateError(null);
    setEndDate(value || null);
    const days = tripLengthDays(draft.startDate, value || null);
    if (days !== null) setRoughDays(days);
  }

  const showFemaleStaffNote = draft.tripType === "school" || draft.tripType === "college";

  const hasGroup = draft.group.total > 0;
  const hasDates = Boolean(draft.startDate && draft.endDate);
  const hasStartLocation = draft.startLocation.trim().length > 0;
  const canContinue = hasGroup && hasDates && hasStartLocation && !dateError;

  if (!isHydrated) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <div className="h-7 w-40 animate-pulse rounded bg-navy/10" />
        <div className="mt-6 flex flex-col gap-3">
          <div className="h-12 animate-pulse rounded-xl bg-navy/5" />
          <div className="h-32 animate-pulse rounded-xl bg-navy/5" />
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link href="/plan/cart" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
        <ArrowLeft size={15} />
        Back to cart
      </Link>

      <h1 className="mt-4 text-2xl font-semibold text-navy">Trip details</h1>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          type="date"
          label="Start date"
          value={draft.startDate ?? ""}
          onChange={(e) => handleStartDate(e.target.value)}
        />
        <Input
          type="date"
          label="End date"
          value={draft.endDate ?? ""}
          onChange={(e) => handleEndDate(e.target.value)}
          error={dateError ?? undefined}
        />
      </div>

      {lengthDays !== null && (
        <p className="mt-2 text-sm text-text-grey tabular-nums">
          That&apos;s {lengthDays} {lengthDays === 1 ? "day" : "days"}.
        </p>
      )}

      {rushAdvisories.length > 0 && (
        <div className="mt-6 flex flex-col gap-4">
          {rushAdvisories.map((advisory) => (
            <div key={advisory.destinationId} className="border border-orange/30 bg-orange/5 px-5 py-4">
              <p className="text-sm font-medium text-navy">
                Dates overlap a busy period for {advisory.destinationName}.
              </p>
              <p className="mt-1 text-xs text-text-grey">
                {advisory.matchedPeriods.map((p) => p.label).join(", ")} — unverified, confirm closer to the date.
              </p>

              {advisory.alternatives.length > 0 && (
                <div className="mt-3 flex flex-col gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-text-grey">
                    Alternatives with the same themes
                  </p>
                  {advisory.alternatives.map((alt) => (
                    <div
                      key={alt.id}
                      className="flex items-center justify-between gap-3 border-t border-navy/10 pt-2 first:border-t-0 first:pt-0"
                    >
                      <span className="text-sm text-navy">{alt.name}</span>
                      <Button variant="outline" size="sm" onClick={() => swapInstead(advisory, alt)}>
                        Add instead
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mt-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-text-grey">Group size</p>
        <div className="mt-3 flex flex-col gap-2">
          <CounterInput
            label="Boys"
            value={draft.group.boys}
            onChange={(value) => setGroup({ boys: value })}
          />
          <CounterInput
            label="Girls"
            value={draft.group.girls}
            onChange={(value) => setGroup({ girls: value })}
          />
          <CounterInput
            label="Staff"
            value={draft.group.staff}
            onChange={(value) => setGroup({ staff: value })}
          />
        </div>
        <p className="mt-2 text-sm text-text-grey tabular-nums">Total: {draft.group.total}</p>

        {showFemaleStaffNote && draft.group.girls > 0 && (
          <p className="mt-2 text-sm text-orange">
            At least one female staff member should travel with the girls.
          </p>
        )}
      </div>

      <div className="mt-8">
        <Input
          label="Start location"
          placeholder="e.g. School campus, Kochi"
          value={draft.startLocation}
          onChange={(e) => setStartLocation(e.target.value)}
        />
      </div>

      <div className="mt-6 flex items-center justify-between rounded-xl bg-navy/[0.03] px-4 py-3">
        <span className="text-base text-navy">Return to starting place</span>
        <Switch checked={draft.returnToStart} onCheckedChange={setReturnToStart} label="Return to starting place" />
      </div>

      {!canContinue && (
        <p className="mt-6 text-sm text-orange">
          {!hasGroup && "Add at least one traveller before continuing. "}
          {!hasDates && "Set a start and end date before continuing. "}
          {!hasStartLocation && "Add a start location before continuing."}
        </p>
      )}

      <Link
        href={canContinue ? "/plan/itinerary" : "#"}
        aria-disabled={!canContinue}
        onClick={(e) => { if (!canContinue) e.preventDefault(); }}
        className={
          canContinue
            ? "mt-8 flex w-full items-center justify-center rounded-full bg-navy px-6 py-3 text-base font-medium text-white hover:bg-navy/90"
            : "mt-8 flex w-full cursor-not-allowed items-center justify-center rounded-full bg-navy/20 px-6 py-3 text-base font-medium text-navy/50"
        }
      >
        Continue to itinerary
      </Link>
    </main>
  );
}
