"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardList,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CoordinatorShell } from "@/components/layout/coordinator/coordinator-shell";
import { useCoordinatorOnboardingState } from "@/lib/use-coordinator-onboarding-state";
import { COORDINATOR_LADDER_STEPS, COORDINATOR_LADDER_INDEX } from "@/lib/coordinator-onboarding";
import { getVerificationRecords, isLevel1Complete } from "@/lib/coordinator-verification-mock";
import { getAvailableAssignments, getAcceptedAssignments } from "@/lib/coordinator-assignments-mock";
import { getTripExecution } from "@/lib/coordinator-trip-execution-mock";
import { getIncidents, getIncidentCounts } from "@/lib/coordinator-incidents-mock";
import { syncPayoutsForCompletedTrips, getPayoutSummary, formatINR } from "@/lib/coordinator-payouts-mock";
import { CurrentAssignmentCard } from "@/components/coordinator/dashboard/current-assignment-card";
import { VerificationLadder } from "@/components/shared/verification-ladder";

const STATE_EXPLANATION: Record<string, string> = {
  unverified: "Complete verification to start accepting assignments.",
  basic_verified: "You can accept ordinary assignments. School-trip assignments need Level 2.",
  fully_verified: "You're eligible for both ordinary and school-trip assignments.",
};

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/**
 * Phase 4 (Field Ops redesign) — the Coordinator dashboard, rebuilt around
 * a single featured Current/Next Assignment card instead of a 4-metric-card
 * row. Every value below is still read from the exact same data sources as
 * before this phase (the one onboarding record, the Phase 11/12/13/14/15
 * verification/assignment/trip-execution/incident/payout stores) — nothing
 * here invents activity, trips, or statistics.
 */
export function OverviewContent() {
  const { state, loaded } = useCoordinatorOnboardingState();

  if (!loaded) {
    return <div className="mx-auto mt-24 h-64 w-full max-w-5xl animate-pulse rounded-2xl bg-navy/[0.04]" />;
  }

  if (!state || state.step !== "complete") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
          <ClipboardList size={26} />
        </span>
        <h1 className="font-heading text-2xl font-semibold text-navy">No Field Coordinator account found</h1>
        <p className="max-w-sm font-body text-base text-text-grey">
          Complete Field Coordinator onboarding first to see your dashboard.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Field Coordinator Onboarding
        </Link>
      </div>
    );
  }

  const { personal, verificationStatus } = state;

  const verificationRecords = getVerificationRecords();
  const level1Done = isLevel1Complete(verificationRecords);

  const availableCount = getAvailableAssignments().length;
  const acceptedTrips = getAcceptedAssignments();
  const executionsById = Object.fromEntries(acceptedTrips.map((t) => [t.id, getTripExecution(t.id)]));
  const ongoingTrips = acceptedTrips.filter((t) => executionsById[t.id].status === "ongoing");
  const upcomingTrips = acceptedTrips
    .filter((t) => executionsById[t.id].status === "upcoming")
    .sort((a, b) => a.departureDate.localeCompare(b.departureDate));
  const completedCount = acceptedTrips.filter((t) => executionsById[t.id].status === "completed").length;

  const featuredTrip = ongoingTrips[0] ?? upcomingTrips[0] ?? null;
  const featuredStatus: "ongoing" | "upcoming" | null = ongoingTrips[0] ? "ongoing" : upcomingTrips[0] ? "upcoming" : null;
  const otherUpcoming = upcomingTrips.filter((t) => t.id !== featuredTrip?.id).slice(0, 3);

  const incidentCounts = getIncidentCounts(getIncidents());
  const payoutRecords = syncPayoutsForCompletedTrips(acceptedTrips, executionsById);
  const payoutSummary = getPayoutSummary(payoutRecords);

  return (
    <CoordinatorShell title="Overview" coordinatorName={personal.fullName}>
      <div className="flex flex-col gap-6 pb-10">
        <div>
          <h2 className="font-heading text-2xl font-bold text-navy">Welcome back, {personal.fullName}.</h2>
          <p className="mt-1 font-body text-sm text-text-grey">{personal.city}</p>
        </div>

        <CurrentAssignmentCard trip={featuredTrip} status={featuredStatus} />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck size={17} className="text-orange" />
              <h3 className="font-heading text-base font-semibold text-navy">Verification</h3>
            </div>
            <VerificationLadder steps={COORDINATOR_LADDER_STEPS} currentIndex={COORDINATOR_LADDER_INDEX[verificationStatus]} variant="field" />
            <p className="font-body text-sm text-navy/70">{STATE_EXPLANATION[verificationStatus]}</p>
            <Link href="/coordinator/verification" className="font-body text-sm font-semibold text-orange underline underline-offset-2">
              View Verification Status
            </Link>
          </div>

          <div className="rounded-2xl border border-orange/20 bg-orange/[0.03] p-6" style={{ boxShadow: "var(--tc-shadow-card)" }}>
            <h3 className="font-heading text-base font-semibold text-navy">Available Assignments</h3>
            <p className="mt-2 font-heading text-3xl font-bold text-navy">{availableCount}</p>
            <p className="mt-1 font-body text-sm text-navy/70">
              {availableCount > 0 ? "Review and accept eligible assignments." : "New demo assignments will appear here when available."}
            </p>
            <Link href="/coordinator/assignments" className={buttonVariants({ variant: "accent", size: "sm", className: "mt-4" })}>
              Explore Assignments
            </Link>
          </div>

          <div className="rounded-2xl border border-navy/10 bg-white p-6" style={{ boxShadow: "var(--tc-shadow-card)" }}>
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-semibold text-navy">Upcoming Trips</h3>
              <Link href="/coordinator/trips" className="font-body text-xs font-semibold text-orange underline underline-offset-2">
                View All
              </Link>
            </div>
            {otherUpcoming.length === 0 ? (
              <p className="mt-4 font-body text-sm text-text-grey">
                {upcomingTrips.length > 0 ? "Your only upcoming trip is featured above." : "No other upcoming trips."}
              </p>
            ) : (
              <div className="mt-3 flex flex-col divide-y divide-navy/10">
                {otherUpcoming.map((trip) => (
                  <div key={trip.id} className="flex items-center gap-2.5 py-2.5 first:pt-0 last:pb-0">
                    <CalendarDays size={14} className="shrink-0 text-navy/40" />
                    <div className="min-w-0">
                      <p className="truncate font-body text-sm font-medium text-navy">{trip.title}</p>
                      <p className="font-body text-xs text-text-grey">{formatDate(trip.departureDate)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-navy/10 bg-white p-6" style={{ boxShadow: "var(--tc-shadow-card)" }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle size={17} className="text-navy/50" />
                <h3 className="font-heading text-base font-semibold text-navy">Incident Reports</h3>
              </div>
              <Link href="/coordinator/incidents" className="font-body text-sm font-semibold text-orange underline underline-offset-2">
                View History
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-navy/[0.03] px-3 py-2.5 text-center">
                <p className="font-heading text-xl font-bold text-navy">{incidentCounts.total}</p>
                <p className="font-body text-xs text-text-grey">Total</p>
              </div>
              <div className="rounded-xl bg-orange/10 px-3 py-2.5 text-center">
                <p className="font-heading text-xl font-bold text-orange">{incidentCounts.underReview}</p>
                <p className="font-body text-xs text-text-grey">Under Review</p>
              </div>
              <div className="rounded-xl bg-mint/20 px-3 py-2.5 text-center">
                <p className="font-heading text-xl font-bold text-navy">{incidentCounts.resolved}</p>
                <p className="font-body text-xs text-text-grey">Resolved</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-navy/10 bg-white p-6" style={{ boxShadow: "var(--tc-shadow-card)" }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Wallet size={17} className="text-navy/50" />
                <h3 className="font-heading text-base font-semibold text-navy">Payouts</h3>
              </div>
              <Link href="/coordinator/payouts" className="font-body text-sm font-semibold text-orange underline underline-offset-2">
                View Payouts
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-orange/10 px-3 py-2.5 text-center">
                <p className="font-heading text-lg font-bold text-orange">{formatINR(payoutSummary.pendingAmount)}</p>
                <p className="font-body text-xs text-text-grey">Pending</p>
              </div>
              <div className="rounded-xl bg-mint/20 px-3 py-2.5 text-center">
                <p className="font-heading text-lg font-bold text-navy">{formatINR(payoutSummary.paidAmount)}</p>
                <p className="font-body text-xs text-text-grey">Paid</p>
              </div>
            </div>
          </div>
        </div>

        {completedCount > 0 && (
          <p className="flex items-center gap-2 font-body text-sm text-text-grey">
            <CheckCircle2 size={14} className="shrink-0 text-mint" />
            {completedCount} completed trip{completedCount === 1 ? "" : "s"} —{" "}
            <Link href="/coordinator/trips" className="font-semibold text-orange underline underline-offset-2">
              view in My Trips
            </Link>
          </p>
        )}

        {!level1Done && (
          <p className="flex items-center gap-2 font-body text-xs text-text-grey">
            <Circle size={12} className="shrink-0 text-navy/30" />
            Level 1 verification requirements aren&rsquo;t complete yet.
          </p>
        )}
      </div>
    </CoordinatorShell>
  );
}
