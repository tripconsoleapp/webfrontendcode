"use client";

import Link from "next/link";
import { AlertTriangle, ArrowLeft, MapPin, UtensilsCrossed, Users } from "lucide-react";
import { useTripContext } from "@/lib/use-trip-context";
import { MEAL_LABELS, MealScheduleConflict } from "@/lib/meal-plan";
import { MealType } from "@/lib/listing-draft";

/** `estimated`/`conflict` are optional, additive (Phase 2e-d) — both come
 *  from `lib/meal-plan.ts`'s `describeMealSchedule()`, never computed here.
 *  Omitting them (an older caller, or a screen where the schedule genuinely
 *  isn't known yet) renders exactly as before this phase. Mirrors
 *  `HotelContextHeader`'s own `estimated`/`conflict` extension. */
export function MealContextHeader({
  backHref,
  backLabel = "Back to Services",
  eyebrow,
  meal,
}: {
  backHref: string;
  backLabel?: string;
  eyebrow: string;
  meal?: {
    destinationName: string;
    dayIndex: number;
    mealType: MealType;
    estimated?: boolean;
    conflict?: MealScheduleConflict | null;
  };
}) {
  const { passengerCount, ready } = useTripContext();

  return (
    <div className="flex flex-col gap-2">
      <Link
        href={backHref}
        className="inline-flex w-fit items-center gap-1.5 font-body text-sm text-text-grey transition-colors hover:text-navy"
      >
        <ArrowLeft size={14} /> {backLabel}
      </Link>
      <p className="font-body text-xs font-semibold uppercase tracking-wide text-orange">
        {eyebrow}
      </p>

      {meal && (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-sm text-text-grey">
            <span className="flex items-center gap-1.5 font-semibold text-navy">
              <MapPin size={13} className="text-orange" /> {meal.destinationName}
            </span>
            <span className="flex items-center gap-1.5">
              Day {meal.dayIndex}
              {meal.estimated && !meal.conflict && (
                <span className="rounded-full bg-navy/[0.06] px-2 py-0.5 font-body text-xs font-medium text-text-grey">
                  Estimated
                </span>
              )}
            </span>
            <span className="flex items-center gap-1.5">
              <UtensilsCrossed size={13} /> {MEAL_LABELS[meal.mealType]}
            </span>
            {ready && passengerCount > 0 && (
              <span className="flex items-center gap-1.5">
                <Users size={13} /> {passengerCount} travelers
              </span>
            )}
          </div>
          {meal.conflict && (
            <p className="flex items-start gap-1.5 rounded-lg bg-orange/10 px-3 py-2 font-body text-xs text-orange">
              <AlertTriangle size={13} className="mt-0.5 shrink-0" />
              {mealConflictMessage(meal.destinationName, meal.dayIndex, meal.conflict)}
            </p>
          )}
        </>
      )}
    </div>
  );
}

/** Wording shared by every screen that shows a confirmed meal's conflict —
 *  must never claim the booking moved or was cancelled, only that the
 *  trip's current schedule no longer lines up with it. */
function mealConflictMessage(destinationName: string, dayIndex: number, conflict: MealScheduleConflict): string {
  const estimatedNote = conflict.estimated ? " (estimated)" : "";
  if (conflict.kind === "destination_mismatch") {
    return `Confirmed for Day ${dayIndex} at ${destinationName}, but your trip now schedules Day ${dayIndex} at ${conflict.scheduledDestinationName}${estimatedNote}. Your booking hasn’t been changed.`;
  }
  if (conflict.kind === "destination_missing") {
    return `Confirmed for Day ${dayIndex} at ${destinationName}, but that day is no longer part of your trip’s current schedule. Your booking hasn’t been changed.`;
  }
  return `Your trip’s current schedule for Day ${dayIndex} at ${destinationName} isn’t available right now, so we can’t confirm it still matches. Your booking hasn’t been changed.`;
}
