"use client";

/**
 * The full plan of a submitted trip, for the admin's review. Read from
 * GET /trips/:id; the plan itself is rendered by TripPlanSections.
 */
import { useEffect, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { adminFetch } from "@/lib/admin/backend-client";
import { TripPlanSections, planTotal, type TripServiceRow } from "@/components/trips/trip-plan-sections";
import { TripProfit } from "@/components/admin/trip-profit";
import type { PricingSettings } from "@/lib/facilitation-charge";
import { DEFAULT_FACILITATION_PERCENT } from "@/lib/trip-operations";
import { TripTotal, type BackendCost } from "@/components/trips/trip-total";

interface TripDetail {
  services: TripServiceRow[];
  costSnapshot: BackendCost | null;
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function BackendTripDetails({ tripId }: { tripId: string }) {
  const [state, setState] = useState<{ trip?: TripDetail; percent?: number; error?: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([adminFetch<TripDetail>(`/trips/${tripId}`), adminFetch<PricingSettings>("/settings/pricing")])
      .then(([trip, pricing]) => !cancelled && setState({ trip, percent: pricing.facilitationChargePercent }))
      .catch((e: unknown) => !cancelled && setState({ error: e instanceof Error ? e.message : "Couldn't load the trip." }));
    return () => {
      cancelled = true;
    };
  }, [tripId]);

  if (!state) {
    return (
      <p className="flex items-center gap-2 py-4 font-body text-sm text-text-grey">
        <Loader2 size={15} className="animate-spin" /> Loading the trip plan…
      </p>
    );
  }
  if (state.error || !state.trip) return <p className="rounded-xl bg-red-50 p-3 font-body text-sm text-red-700">{state.error}</p>;

  const services = state.trip.services;
  const cost = state.trip.costSnapshot;
  const organizerTotal = planTotal(services);
  // The facilitation charge is expected; only a different services price is a problem.
  const mispriced = cost?.subtotal !== undefined && Math.abs(cost.subtotal - organizerTotal) > 1;

  return (
    <div className="flex flex-col gap-4" data-testid="trip-details">
      <TripTotal servicesTotal={organizerTotal} cost={cost} currentPercent={state.percent ?? DEFAULT_FACILITATION_PERCENT} />
      {mispriced && (
        <p className="flex items-start gap-2 font-body text-xs text-amber-800">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          The organizer saw {inr(organizerTotal)} for these services, but the backend priced them at {inr(cost.subtotal ?? 0)}. Check the prices below before approving.
        </p>
      )}
      <TripProfit tripId={tripId} />
      <TripPlanSections services={services} />
    </div>
  );
}
