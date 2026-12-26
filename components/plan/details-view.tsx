"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { CounterInput } from "@/components/ui/counter-input";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useTripDraft } from "@/lib/plan/trip-draft";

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
    setStartDate,
    setEndDate,
    setGroup,
    setStartLocation,
    setReturnToStart,
    setRoughDays,
  } = useTripDraft();
  const [dateError, setDateError] = useState<string | null>(null);

  const lengthDays = useMemo(
    () => tripLengthDays(draft.startDate, draft.endDate),
    [draft.startDate, draft.endDate]
  );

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

      <Link
        href="/plan/itinerary"
        className="mt-8 flex w-full items-center justify-center rounded-full bg-navy px-6 py-3 text-base font-medium text-white hover:bg-navy/90"
      >
        Continue to itinerary
      </Link>
    </main>
  );
}
