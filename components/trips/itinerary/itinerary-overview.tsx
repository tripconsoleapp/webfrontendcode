"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { AlertTriangle, ArrowRight, Circle, Info } from "lucide-react";
import { formatCurrency } from "@/lib/mock-trips";
import { useTripContext } from "@/lib/use-trip-context";
import { ItineraryDraft, getBackendTripId, getItineraryDraft, getServicesDraft, saveItineraryDraft } from "@/lib/listing-draft";
import {
  buildReturnLegForItinerary,
  buildRoadLegsForItinerary,
  dayPlannedMinutes,
  dayTotalCost,
  generateItinerary,
  isItineraryOrderStale,
} from "@/lib/itinerary";
import { ItineraryContextHeader, TravelerSummary } from "./itinerary-context-header";
import { useAuth } from "@/lib/auth-context";
import { findItineraryConfigurationSnapshot, type BackendTripService } from "@/lib/itinerary-service-api";
import { FormError } from "@/components/ui/form-error";

function formatPlannedHours(minutes: number) {
  const hours = minutes / 60;
  return `${hours % 1 === 0 ? hours : hours.toFixed(1)} hrs planned`;
}

function formatDayDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { month: "long", day: "numeric", weekday: "long" });
}

export function ItineraryOverview({ template }: { template?: string }) {
  const router = useRouter();
  const shouldReduce = useReducedMotion();
  const trip = useTripContext();
  const templateQuery = template ? `?template=${template}` : "";
  const { authedFetch } = useAuth();

  const [itinerary, setItinerary] = useState<ItineraryDraft | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [regenerateError, setRegenerateError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let draft = getItineraryDraft();

      // Backend is authoritative once a real trip exists — recover a
      // previously saved itinerary configuration that isn't in local state
      // (e.g. after a refresh cleared sessionStorage) and restore it
      // exactly as saved. Never overrides a draft that's already present
      // locally, and never regenerates — the frontend's own generation/
      // editing logic (lib/itinerary.ts) is not invoked here at all.
      const backendTripId = getBackendTripId();
      if ((draft.status === "not_generated" || draft.days.length === 0) && backendTripId) {
        try {
          const backendTrip = await authedFetch<{ services: BackendTripService[] }>(
            `/trips/${backendTripId}`
          );
          const restored = findItineraryConfigurationSnapshot(backendTrip.services ?? []);
          if (restored) {
            draft = restored;
            saveItineraryDraft(draft);
          }
        } catch {
          // Non-fatal — the organizer just continues with local/generation
          // behavior; a subsequent save still reports its own success/failure.
        }
      }

      if (cancelled) return;
      setItinerary(draft);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (itinerary && (itinerary.status === "not_generated" || itinerary.days.length === 0)) {
      router.replace(`/trips/create/itinerary${templateQuery}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itinerary]);

  if (!itinerary || itinerary.status === "not_generated" || itinerary.days.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <ItineraryContextHeader backHref={`/trips/create/services${templateQuery}`} eyebrow="Itinerary" />
        <div className="h-40 animate-pulse rounded-2xl bg-navy/[0.04]" />
      </div>
    );
  }

  // destinationIds (plural) so a multi-destination day doesn't undercount —
  // falls back to the singular field for an itinerary generated before
  // Phase 2c.
  const destinationCount = new Set(itinerary.days.flatMap((d) => d.destinationIds ?? [d.destinationId])).size;
  // The organizer reordered/added/removed a destination after this
  // itinerary was generated — never silently keep showing the old
  // sequence as current. Regeneration is an explicit action below, never
  // automatic, so a manually edited itinerary is never discarded unseen.
  // allStops (not stops) — the itinerary now includes day-visit
  // destinations too (Phase 2c), so staleness must compare against the
  // full current order, not just the overnight-filtered one.
  const stale = trip.ready && isItineraryOrderStale(itinerary, trip.allStops.map((s) => s.id));

  async function handleRegenerate() {
    setRegenerating(true);
    setRegenerateError(null);
    try {
      const services = getServicesDraft();
      const [roadLegs, returnLeg] = await Promise.all([
        buildRoadLegsForItinerary(trip.startLocationLat, trip.startLocationLng, trip.allStops),
        buildReturnLegForItinerary(trip.allStops[trip.allStops.length - 1], trip.startLocationLat, trip.startLocationLng),
      ]);
      const fresh = generateItinerary({
        stops: trip.allStops,
        startDate: trip.startDate,
        endDate: trip.endDate,
        startTime: trip.startTime,
        returnDeadline: trip.returnDeadline,
        startLocationId: trip.startLocationId,
        startLocationName: trip.startLocationName,
        services,
        roadLegs,
        returnLeg,
      });
      saveItineraryDraft(fresh);
      setItinerary(fresh);
    } catch {
      setRegenerateError("Couldn't regenerate the itinerary. Please try again.");
    } finally {
      setRegenerating(false);
    }
  }

  const container: Variants = { hidden: {}, show: { transition: { staggerChildren: shouldReduce ? 0 : 0.08 } } };
  const item: Variants = shouldReduce
    ? { hidden: { opacity: 1, y: 0 }, show: { opacity: 1, y: 0 } }
    : { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] } } };

  return (
    <div className="flex flex-col gap-6 pb-10">
      <ItineraryContextHeader backHref={`/trips/create/services${templateQuery}`} eyebrow="Itinerary" />

      <div>
        <h1 className="font-heading text-2xl font-bold text-navy">Itinerary</h1>
        <p className="mt-1 font-body text-sm text-text-grey">
          {itinerary.days.length} Days &middot; {destinationCount} Destinations &middot; <TravelerSummary />
        </p>
        <p className="mt-2 flex items-center gap-1.5 font-body text-sm text-orange">
          <Circle size={8} className="fill-orange" /> Draft &mdash; you can edit before submitting
        </p>
      </div>

      {stale && (
        <div className="flex flex-col gap-3 rounded-2xl border border-orange/30 bg-orange/5 p-5">
          <div className="flex items-start gap-2">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-orange" />
            <div>
              <p className="font-body text-sm font-semibold text-navy">
                This itinerary is out of date
              </p>
              <p className="mt-1 font-body text-sm text-text-grey">
                The destinations below no longer match your current route order on the Destinations
                &amp; Route step. Regenerating will rebuild the day-by-day plan to match your current
                destinations and nights &mdash; any activities, meals, or blocks you&apos;ve added or
                edited by hand in the existing itinerary will be replaced.
              </p>
            </div>
          </div>
          {regenerateError && <FormError message={regenerateError} />}
          <div>
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={regenerating}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-orange px-5 py-2.5 font-body text-sm font-semibold text-white transition-colors hover:bg-orange/90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {regenerating ? "Regenerating..." : "Regenerate Itinerary"}
            </button>
          </div>
        </div>
      )}

      {/* Scheduling notices from the central engine (Phase 2c) — purely
          informational, never a blocker: a missing start time/return
          deadline or a tight return journey doesn't stop anyone from
          continuing, it's just surfaced honestly instead of silently
          assumed. */}
      {itinerary.scheduleWarnings && itinerary.scheduleWarnings.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-navy/10 bg-navy/[0.02] p-5">
          <p className="flex items-center gap-1.5 font-body text-sm font-semibold text-navy">
            <Info size={14} /> {itinerary.feasible === false ? "Scheduling notices" : "Scheduling estimates used"}
          </p>
          <div className="flex flex-col gap-1.5">
            {itinerary.scheduleWarnings.map((w, i) => (
              <p key={i} className="font-body text-xs text-text-grey">
                {w}
              </p>
            ))}
          </div>
        </div>
      )}

      <motion.div variants={container} initial="hidden" animate="show" className="flex flex-col">
        {itinerary.days.map((day) => {
          const timedBlocks = day.blocks.filter((b) => b.type !== "free_time" && b.type !== "stay");
          const highlights = timedBlocks.slice(0, 5);
          const errorCount = day.conflicts.filter((c) => c.level === "error").length;
          const warningCount = day.conflicts.filter((c) => c.level === "warning").length;
          const cost = dayTotalCost(day);
          // Every destination arriving this day, not just the first
          // (Phase 2c) — falls back to the single legacy name when this
          // day only hosts a continuing stay or a checkout.
          const destinationLabel =
            day.stopSchedules && day.stopSchedules.length > 0
              ? day.stopSchedules.map((s) => s.destinationName).join(" + ")
              : day.destinationName;

          return (
            <motion.div key={day.dayIndex} variants={item} className="flex flex-col gap-3 border-b border-navy/10 py-6 first:pt-0 last:border-b-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Day {day.dayIndex}</p>
                  <h2 className="font-heading text-lg font-semibold text-navy">{formatDayDate(day.date)}</h2>
                  <p className="font-body text-sm text-text-grey">{destinationLabel}</p>
                </div>
                <div className="text-right">
                  {cost > 0 && <p className="font-heading text-base font-bold text-navy">{formatCurrency(cost)}</p>}
                  {errorCount > 0 ? (
                    <p className="flex items-center justify-end gap-1 font-body text-xs font-medium text-destructive">
                      <AlertTriangle size={12} /> {errorCount} conflict{errorCount === 1 ? "" : "s"}
                    </p>
                  ) : warningCount > 0 ? (
                    <p className="flex items-center justify-end gap-1 font-body text-xs font-medium text-orange">
                      <AlertTriangle size={12} /> {warningCount} warning{warningCount === 1 ? "" : "s"}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                {highlights.map((b) => (
                  <div key={b.id} className="flex items-baseline gap-3 font-body text-sm">
                    <span className="w-12 shrink-0 text-text-grey">{b.startTime}</span>
                    <span className="text-navy">{b.title}</span>
                  </div>
                ))}
                {timedBlocks.length === 0 && <p className="font-body text-sm text-text-grey">No activities or meals planned yet.</p>}
              </div>

              <div className="flex items-center justify-between">
                <p className="font-body text-xs text-text-grey">{formatPlannedHours(dayPlannedMinutes(day))}</p>
                <button
                  type="button"
                  onClick={() => router.push(`/trips/create/itinerary/day/${day.dayIndex}${templateQuery}`)}
                  className="font-body text-sm font-semibold text-orange underline underline-offset-2"
                >
                  View day &rarr;
                </button>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => router.push(`/trips/create/itinerary/review${templateQuery}`)}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-navy px-6 py-3 font-body text-sm font-semibold text-white transition-colors hover:bg-navy/90"
        >
          Review Itinerary <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
