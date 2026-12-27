"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { AlertTriangle, ArrowLeft, ArrowRight, Clock, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatCurrency } from "@/lib/mock-trips";
import { useTripContext } from "@/lib/use-trip-context";
import { TripRecord, TripVerification, getBackendTripId, getServicesDraft, getTripRecord, saveTripRecord } from "@/lib/listing-draft";
import { useDemoInbox } from "@/lib/demo-inbox";
import { DEMO_MODE } from "@/lib/demo-backend";
import { useAuth } from "@/lib/auth-context";
import { backendTripDecision, fetchTrip, submitTrip } from "@/lib/trip-api";
import { sendTripInboxRequest } from "@/lib/trip-inbox";
import { computeTripPricing, createCostSnapshot, createNotification, currentCostSnapshot, pricingDelta, supersedeCostSnapshots } from "@/lib/trip-operations";
import { useFacilitationPercent } from "@/lib/facilitation-charge";

const AFFECTED_LABEL: Record<NonNullable<TripVerification["affectedSection"]>, string> = {
  vehicle: "Transport",
  hotel: "Hotel",
  restaurant: "Meals",
  activities: "Activities",
  passengers: "Passenger Details",
};

const AFFECTED_HREF: Record<NonNullable<TripVerification["affectedSection"]>, (tripId: string) => string> = {
  vehicle: () => "/trips/create/services/vehicle",
  hotel: () => "/trips/create/services/hotel",
  restaurant: () => "/trips/create/services/restaurant",
  activities: () => "/trips/create/services/activities",
  passengers: (tripId) => `/trips/${tripId}/passengers`,
};

/** Records the admin's verdict on the current cost snapshot, with the
 *  Organizer's notification. Returns null if there is nothing to decide. */
function applyVerificationDecision(
  tripId: string,
  outcome: "approved" | "needs_changes",
  notes: string | null,
  affectedSection: NonNullable<TripVerification["affectedSection"]> | null
): TripRecord | null {
  const record = getTripRecord();
  const snapshot = currentCostSnapshot(record.costSnapshots);
  if (record.id !== tripId || !snapshot) return null;
  const notification =
    outcome === "approved"
      ? createNotification({
          type: "verification",
          severity: "success",
          title: "Trip verified",
          message: `Your cost snapshot (version ${snapshot.version}) has been approved. Payment is now available.`,
          actionHref: `/trips/${tripId}/payment`,
        })
      : createNotification({
          type: "verification",
          severity: "action_required",
          title: "Changes requested",
          message: notes ?? "TripConsole has requested changes to this submission.",
          actionHref: `/trips/${tripId}/verification`,
        });
  const next: TripRecord = {
    ...record,
    status: outcome === "approved" && record.status === "submitted" ? "verified" : record.status,
    verification: { status: outcome, reviewedAt: new Date().toISOString(), notes, affectedSection, snapshotId: snapshot.id },
    notifications: [...record.notifications, notification],
  };
  saveTripRecord(next);
  return next;
}

export function VerificationStatus({ tripId }: { tripId: string }) {
  const router = useRouter();
  const shouldReduce = useReducedMotion();
  const trip = useTripContext();
  const charge = useFacilitationPercent();
  const [record, setRecord] = useState<TripRecord | null>(null);
  const startedReview = useRef(false);
  const [resubmitError, setResubmitError] = useState<string | null>(null);

  useEffect(() => {
    setRecord(getTripRecord());
  }, []);

  useEffect(() => {
    if (!record || record.verification.status !== "pending" || startedReview.current) return;
    startedReview.current = true;
    const t = setTimeout(() => {
      const current = getTripRecord();
      const next = { ...current, verification: { ...current.verification, status: "in_review" as const } };
      saveTripRecord(next);
      setRecord(next);
    }, shouldReduce ? 0 : 900);
    return () => clearTimeout(t);
  }, [record, shouldReduce]);

  // Demo inbox (lib/demo-inbox.ts): a snapshot waiting for verification is
  // sent to the Admin Panel, and the admin's decision is applied here.
  const inbox = useDemoInbox();
  const waitingSnapshotId =
    record && record.id === tripId && (record.verification.status === "pending" || record.verification.status === "in_review")
      ? currentCostSnapshot(record.costSnapshots)?.id ?? null
      : null;

  useEffect(() => {
    if (record && waitingSnapshotId) sendTripInboxRequest(record);
  }, [record, waitingSnapshotId]);

  const adminDecision = (() => {
    if (!record || !waitingSnapshotId) return null;
    const request = inbox.requests.find((r) => r.id === `trip:${record.id}`);
    if (!request || request.snapshotId !== waitingSnapshotId || request.status === "pending") return null;
    return request.history[request.history.length - 1] ?? null;
  })();

  // Backend mode: the trip was submitted to the backend (PATCH
  // /trips/:id/status), and the Admin Panel decides it there. While it
  // waits, check its status every few seconds.
  const { status: authStatus, isDemoSession, authedFetch } = useAuth();
  const useBackend = !DEMO_MODE && authStatus === "authenticated" && !isDemoSession;
  useEffect(() => {
    if (!useBackend || !waitingSnapshotId) return;
    const backendTripId = getBackendTripId();
    if (!backendTripId) return;
    let cancelled = false;
    const check = async () => {
      try {
        const decision = backendTripDecision(await fetchTrip(backendTripId, authedFetch));
        if (cancelled || !decision) return;
        const next =
          decision.outcome === "approved"
            ? applyVerificationDecision(tripId, "approved", null, null)
            : applyVerificationDecision(
                tripId,
                "needs_changes",
                decision.outcome === "rejected" ? `Rejected: ${decision.note}` : decision.note,
                null
              );
        if (next) setRecord(next);
      } catch {
        // Offline or signed out: try again on the next tick.
      }
    };
    void check();
    const timer = setInterval(check, 5000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [useBackend, waitingSnapshotId, tripId, authedFetch]);

  useEffect(() => {
    if (!adminDecision) return;
    const t = setTimeout(() => {
      const next =
        adminDecision.status === "approved"
          ? applyVerificationDecision(tripId, "approved", null, null)
          : applyVerificationDecision(tripId, "needs_changes", adminDecision.reason, adminDecision.affectedSection ?? null);
      if (next) setRecord(next);
    }, 0);
    return () => clearTimeout(t);
  }, [adminDecision, tripId]);

  if (!record) {
    return <div className="h-64 animate-pulse rounded-2xl bg-navy/[0.04]" />;
  }

  if (record.id !== tripId) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl bg-navy/[0.02] px-6 py-16 text-center">
        <p className="font-heading text-base font-semibold text-navy">This trip couldn&rsquo;t be found.</p>
        <Link href="/trips" className="font-body text-sm font-semibold text-orange underline underline-offset-2">Back to My Trips</Link>
      </div>
    );
  }

  const snapshot = currentCostSnapshot(record.costSnapshots);
  const livePricing = computeTripPricing(getServicesDraft(), { passengerCount: trip.passengerCount, participantBreakdown: trip.participantBreakdown }, charge.percent);
  const approvedButStale = record.verification.status === "approved" && snapshot !== null && pricingDelta(livePricing, snapshot) !== 0;

  function persist(next: TripRecord) {
    saveTripRecord(next);
    setRecord(next);
  }

  async function resubmit() {
    if (!record) return;
    if (useBackend) {
      // The admin's "send back" put the backend trip in DRAFT: submit it
      // again there, or the next status check reads the old decision.
      const backendTripId = getBackendTripId();
      if (!backendTripId) {
        setResubmitError("This trip isn't saved to the server — go back to Trip Basics and try again.");
        return;
      }
      try {
        setResubmitError(null);
        await submitTrip(backendTripId, authedFetch, charge.percent);
      } catch (e) {
        setResubmitError(e instanceof Error ? e.message : "Couldn't resubmit the trip.");
        charge.reload();
        return;
      }
    }
    const services = getServicesDraft();
    const pricing = computeTripPricing(services, { passengerCount: trip.passengerCount, participantBreakdown: trip.participantBreakdown }, charge.percent);
    const latest = currentCostSnapshot(record.costSnapshots);
    let costSnapshots = record.costSnapshots;
    if (!latest || latest.total !== pricing.total) {
      costSnapshots = [...supersedeCostSnapshots(record.costSnapshots), createCostSnapshot(pricing, record.costSnapshots)];
    }
    const next: TripRecord = {
      ...record,
      costSnapshots,
      verification: { status: "pending", reviewedAt: null, notes: null, affectedSection: null, snapshotId: currentCostSnapshot(costSnapshots)?.id ?? null },
    };
    persist(next);
    startedReview.current = false;
  }

  return (
    <div className="flex flex-col gap-8 pb-10">
      <Link href={`/trips/${tripId}/operations`} className="inline-flex w-fit items-center gap-1.5 font-body text-sm text-text-grey transition-colors hover:text-navy">
        <ArrowLeft size={14} /> Back to operations
      </Link>

      <div>
        <p className="font-body text-sm font-semibold uppercase tracking-wide text-orange">{record.reference}</p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-navy">Admin Verification</h1>
      </div>

      {record.verification.status === "pending" && (
        <StatusCard icon={Clock} tone="pending" title="Awaiting Review" body="Your submission is queued for review by the TripConsole team." />
      )}

      {record.verification.status === "in_review" && (
        <>
          <StatusCard icon={Clock} tone="active" title="Under Review" body="TripConsole is checking trip details, pricing, and the submitted cost snapshot." />
          <div className="rounded-2xl border border-dashed border-navy/20 p-6">
            <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Demo · Admin Panel</p>
            <p className="mt-1 font-body text-sm text-text-grey">
              This request is in the Admin Panel under Trips &amp; Bookings. When an admin approves it or asks for changes, the result appears here.
            </p>
            <Link href="/admin/bookings" target="_blank" className="mt-3 inline-flex items-center gap-1.5 font-body text-sm font-semibold text-orange underline underline-offset-2">
              Open the Admin Panel <ArrowRight size={13} />
            </Link>
          </div>
        </>
      )}

      {record.verification.status === "needs_changes" && (
        <>
          <StatusCard icon={AlertTriangle} tone="attention" title="Action Required" body={record.verification.notes ?? "TripConsole has requested changes to this submission."} />
          {record.verification.affectedSection && (
            <div className="flex items-center justify-between rounded-2xl bg-navy/[0.02] px-6 py-4">
              <p className="font-body text-sm text-navy">Affected section: <span className="font-semibold">{AFFECTED_LABEL[record.verification.affectedSection]}</span></p>
              <button
                type="button"
                onClick={() => router.push(AFFECTED_HREF[record.verification.affectedSection!](tripId))}
                className="inline-flex items-center gap-1.5 rounded-full bg-orange px-4 py-2 font-body text-sm font-semibold text-white transition-colors hover:bg-orange/90"
              >
                Review & Fix <ArrowRight size={13} />
              </button>
            </div>
          )}
          <button type="button" onClick={resubmit} className="inline-flex w-fit items-center gap-1.5 rounded-full bg-navy px-6 py-3 font-body text-sm font-semibold text-white transition-colors hover:bg-navy/90">
            Resubmit for Review
          </button>
          {resubmitError && <p className="font-body text-sm text-red-700">{resubmitError}</p>}
        </>
      )}

      {record.verification.status === "approved" && snapshot && (
        <>
          <motion.div initial={shouldReduce ? undefined : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center gap-3 rounded-2xl bg-mint/20 px-6 py-10 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-mint text-navy">
              <ShieldCheck size={26} />
            </span>
            <h2 className="font-heading text-xl font-bold text-navy">Verification Approved</h2>
            <p className="max-w-md font-body text-sm text-text-grey">Your submitted trip and cost snapshot have been reviewed by TripConsole.</p>
          </motion.div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="rounded-2xl border border-navy/10 p-5">
              <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Approved Snapshot &middot; Version {snapshot.version}</p>
              <p className="mt-1 font-heading text-lg font-bold text-navy">{formatCurrency(snapshot.total)}</p>
            </div>
            <div className="rounded-2xl border border-navy/10 p-5">
              <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Verified Travelers</p>
              <p className="mt-1 font-heading text-lg font-bold text-navy">{record.passengerManagement.travelers.filter((t) => t.registrationStatus === "verified").length} / {snapshot.totalTravelerCount}</p>
            </div>
          </div>

          {approvedButStale ? (
            <>
              <StatusCard
                icon={AlertTriangle}
                tone="attention"
                title="This trip no longer matches the approved snapshot"
                body={`A service was changed after approval — the current estimate is ${formatCurrency(livePricing.total)}. Resubmit to lock a new snapshot and start a fresh review before payment can proceed.`}
              />
              <button type="button" onClick={resubmit} className="inline-flex w-fit items-center gap-1.5 rounded-full bg-navy px-6 py-3 font-body text-sm font-semibold text-white transition-colors hover:bg-navy/90">
                Resubmit for Review
              </button>
            </>
          ) : (
            <button type="button" onClick={() => router.push(`/trips/${tripId}/payment`)} className="inline-flex w-fit items-center gap-1.5 rounded-full bg-orange px-6 py-3 font-body text-sm font-semibold text-white transition-colors hover:bg-orange/90">
              Proceed to Payment <ArrowRight size={14} />
            </button>
          )}
        </>
      )}
    </div>
  );
}

function StatusCard({ icon: Icon, tone, title, body }: { icon: typeof Clock; tone: "pending" | "active" | "attention"; title: string; body: string }) {
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl px-6 py-5", tone === "attention" ? "bg-destructive-soft" : tone === "active" ? "bg-orange/10" : "bg-navy/[0.03]")}>
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", tone === "attention" ? "bg-destructive text-white" : tone === "active" ? "bg-orange text-white" : "bg-navy/10 text-navy")}>
        <Icon size={16} />
      </span>
      <div>
        <p className={cn("font-heading text-base font-semibold", tone === "attention" ? "text-destructive" : "text-navy")}>{title}</p>
        <p className={cn("mt-0.5 font-body text-sm", tone === "attention" ? "text-destructive" : "text-text-grey")}>{body}</p>
      </div>
    </div>
  );
}
