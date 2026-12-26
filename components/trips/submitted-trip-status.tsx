"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock, RotateCcw, XCircle, type LucideIcon } from "lucide-react";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/cn";
import { getBackendTripId } from "@/lib/listing-draft";
import { formatDateRange } from "@/lib/mock-trips";
import { GROUP_STATE_LABELS, type PlanTripGroupState } from "@/lib/plan/trips";
import { submittedTripState } from "@/lib/submitted-trips";
import { fetchTrip, type BackendTrip } from "@/lib/trip-api";
import { TripPlanSections, planTotal, type TripServiceRow } from "./trip-plan-sections";

const CHECK_EVERY_MS = 10000;

interface TripDetail extends BackendTrip {
  startDate: string;
  endDate: string;
  participantCount: number;
  staffCount?: number | null;
  reviewedAt?: string | null;
  adminNote?: string | null;
  services: TripServiceRow[];
}

const STATUS: Partial<Record<PlanTripGroupState, { icon: LucideIcon; tone: string; text: string }>> = {
  under_review: { icon: Clock, tone: "bg-navy/5 text-navy", text: "TripConsole is checking your trip. This page updates by itself once there is a decision." },
  approved: { icon: CheckCircle2, tone: "bg-mint/40 text-navy", text: "TripConsole has approved your trip." },
  confirmed: { icon: CheckCircle2, tone: "bg-mint/40 text-navy", text: "Your trip is confirmed." },
  completed: { icon: CheckCircle2, tone: "bg-navy/5 text-navy", text: "This trip is over." },
  changes_requested: { icon: RotateCcw, tone: "bg-orange/10 text-orange", text: "TripConsole sent your trip back. Make the changes below and submit it again." },
  cancelled: { icon: XCircle, tone: "bg-red-50 text-red-700", text: "This trip was rejected or cancelled." },
};

/** A trip submitted to the backend, as the organizer sees it: what the admin
 *  decided, their note, and the plan that was submitted. */
export function SubmittedTripStatus({ tripId }: { tripId: string }) {
  const { status: authStatus, user, authedFetch } = useAuth();
  const [result, setResult] = useState<{ trip?: TripDetail; error?: string } | null>(null);
  const [reload, setReload] = useState(0);
  const waiting = result?.trip?.status === "UNDER_REVIEW";

  useEffect(() => {
    if (authStatus !== "authenticated") return;
    let cancelled = false;
    fetchTrip(tripId, authedFetch)
      .then((trip) => !cancelled && setResult({ trip: trip as TripDetail }))
      .catch((e: unknown) => {
        if (cancelled) return;
        // 403: someone else's trip. Don't offer to try again.
        const missing = e instanceof ApiError && (e.status === 403 || e.status === 404);
        // A failed re-check leaves the trip on screen.
        setResult((current) => (current?.trip ? { ...current } : { error: missing ? "missing" : "failed" }));
      });
    return () => {
      cancelled = true;
    };
  }, [authStatus, authedFetch, tripId, reload]);

  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setReload((n) => n + 1), CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, [waiting]);

  const back = (
    <Link href="/trips" className="inline-flex w-fit items-center gap-1.5 font-body text-sm text-text-grey hover:text-navy">
      <ArrowLeft size={14} /> My Trips
    </Link>
  );

  if (!result) return <div className="h-64 animate-pulse rounded-2xl bg-navy/[0.04]" aria-label="Loading your trip" />;

  const { trip } = result;
  if (result.error === "failed") {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <p role="alert" className="font-body text-sm text-navy">
          This trip couldn&rsquo;t be loaded.{" "}
          <button type="button" onClick={() => setReload((n) => n + 1)} className="font-semibold text-orange underline underline-offset-2">
            Try again
          </button>
        </p>
      </div>
    );
  }
  if (!trip || trip.organizerId !== user?.userId) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <p className="font-heading text-base font-semibold text-navy">This trip couldn&rsquo;t be found.</p>
      </div>
    );
  }

  const state = submittedTripState(trip);
  const info = state ? STATUS[state] : undefined;
  const Icon = info?.icon ?? Clock;
  const travellers = trip.participantCount + (trip.staffCount ?? 0);
  const editableHere = getBackendTripId() === trip.id;

  return (
    <div className="flex max-w-3xl flex-col gap-6 pb-10">
      {back}
      <div>
        <h1 className="font-heading text-2xl font-bold text-navy">{trip.title}</h1>
        <p className="mt-1 font-body text-sm text-text-grey">
          {formatDateRange(trip.startDate.slice(0, 10), trip.endDate.slice(0, 10))} &middot; {travellers} travellers
        </p>
      </div>

      <section aria-live="polite" className={cn("rounded-2xl p-5", info?.tone ?? "bg-navy/5 text-navy")}>
        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">
          <Icon size={20} /> {state ? GROUP_STATE_LABELS[state] : "Not submitted yet"}
        </h2>
        <p className="mt-1 font-body text-sm text-navy">{info?.text ?? "This trip hasn\u2019t been submitted for approval."}</p>
        {trip.adminNote && state !== "under_review" && (
          <p className="mt-3 font-body text-sm text-navy">
            <span className="font-semibold">Note from TripConsole:</span> {trip.adminNote}
          </p>
        )}
        {state === "changes_requested" &&
          (editableHere ? (
            <Link href="/trips/create/services" className="mt-3 inline-block font-body text-sm font-semibold text-orange underline underline-offset-2">
              Edit this trip
            </Link>
          ) : (
            <p className="mt-3 font-body text-sm text-navy">It can only be edited in the browser tab where you planned it.</p>
          ))}
      </section>

      <div className="flex items-center justify-between rounded-xl bg-navy/[0.03] p-4">
        <p className="font-body text-sm text-text-grey">Total of your services</p>
        <p className="font-heading text-xl font-bold text-navy">₹{Math.round(planTotal(trip.services)).toLocaleString("en-IN")}</p>
      </div>

      <TripPlanSections services={trip.services} />
    </div>
  );
}
