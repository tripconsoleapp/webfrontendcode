"use client";

/**
 * The full plan of a submitted trip, for the admin's review. Read from
 * GET /trips/:id; the plan itself is rendered by TripPlanSections.
 */
import { useEffect, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { adminFetch } from "@/lib/admin/backend-client";
import { TripPlanSections, planTotal, type TripServiceRow } from "@/components/trips/trip-plan-sections";

interface TripDetail {
  services: TripServiceRow[];
  costSnapshot: { totalAmount?: number } | null;
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function BackendTripDetails({ tripId }: { tripId: string }) {
  const [state, setState] = useState<{ trip?: TripDetail; error?: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminFetch<TripDetail>(`/trips/${tripId}`)
      .then((trip) => !cancelled && setState({ trip }))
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
  const organizerTotal = planTotal(services);
  const backendTotal = state.trip.costSnapshot?.totalAmount ?? 0;

  return (
    <div className="flex flex-col gap-4" data-testid="trip-details">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-navy/[0.03] p-4">
        <div>
          <p className="font-body text-xs uppercase tracking-wide text-text-grey">Organizer&apos;s total (prices shown on the website)</p>
          <p className="font-heading text-xl font-bold text-navy">{inr(organizerTotal)}</p>
        </div>
        {backendTotal !== organizerTotal && (
          <p className="flex max-w-md items-start gap-2 font-body text-xs text-amber-800">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            The backend cost snapshot says {inr(backendTotal)}: it can&apos;t price these services yet, so check the organizer&apos;s prices below.
          </p>
        )}
      </div>
      <TripPlanSections services={services} />
    </div>
  );
}
