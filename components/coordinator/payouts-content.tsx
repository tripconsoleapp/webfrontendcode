"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Info, UserCog, Wallet } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CoordinatorShell } from "@/components/layout/coordinator/coordinator-shell";
import { useCoordinatorOnboardingState } from "@/lib/use-coordinator-onboarding-state";
import { getAcceptedAssignments } from "@/lib/coordinator-assignments-mock";
import { getTripExecution, TripExecutionRecord } from "@/lib/coordinator-trip-execution-mock";
import {
  PayoutRecord,
  PayoutStatus,
  DEMO_DAILY_RATE_INR,
  syncPayoutsForCompletedTrips,
  getPayoutSummary,
  confirmPayout,
  formatINR,
} from "@/lib/coordinator-payouts-mock";
import { PayoutsList } from "@/components/coordinator/payouts/payouts-list";
import { AdminSimulationPanel } from "@/components/coordinator/payouts/admin-simulation-panel";

type FilterValue = "all" | PayoutStatus;

const FILTERS: { value: FilterValue; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending_confirmation", label: "Pending Confirmation" },
  { value: "paid", label: "Paid" },
];

/**
 * /coordinator/payouts — Phase 15. On mount, backfills/generates payout
 * records for every accepted trip that's Completed and doesn't have one
 * yet (lib/coordinator-payouts-mock.ts#syncPayoutsForCompletedTrips) —
 * this is what makes trips completed before this phase existed receive
 * their missing payout the first time this page opens (Task 5), and is
 * safe to re-run on every mount/refresh since that function's own
 * duplicate guard means repeated visits never create a second payout for
 * the same trip (Task 2/6).
 *
 * This page is READ-ONLY for the Coordinator (Task 7) — the only mutator
 * it ever calls is `confirmPayout`, and only from within
 * AdminSimulationPanel, which only renders behind `?adminSim=1`.
 */
export function PayoutsContent() {
  const { state, loaded } = useCoordinatorOnboardingState();
  const searchParams = useSearchParams();
  const adminSimEnabled = searchParams.get("adminSim") === "1";

  const [payouts, setPayouts] = useState<PayoutRecord[] | null>(null);
  const [filter, setFilter] = useState<FilterValue>("all");

  useEffect(() => {
    if (loaded && state && state.step === "complete") {
      const acceptedTrips = getAcceptedAssignments();
      const executionsById: Record<string, TripExecutionRecord> = Object.fromEntries(
        acceptedTrips.map((t) => [t.id, getTripExecution(t.id)])
      );
      setPayouts(syncPayoutsForCompletedTrips(acceptedTrips, executionsById));
    }
  }, [loaded, state]);

  function handleConfirmPayout(payoutId: string) {
    setPayouts(confirmPayout(payoutId));
  }

  if (!loaded) {
    return <div className="mx-auto mt-24 h-64 w-full max-w-5xl animate-pulse rounded-2xl bg-navy/[0.04]" />;
  }

  if (!state || state.step !== "complete") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
          <UserCog size={26} />
        </span>
        <h1 className="font-heading text-2xl font-semibold text-navy">No Field Coordinator account found</h1>
        <p className="max-w-sm font-body text-base text-text-grey">
          Complete Field Coordinator onboarding first to see your payouts.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Field Coordinator Onboarding
        </Link>
      </div>
    );
  }

  if (payouts === null) {
    return (
      <CoordinatorShell title="Payouts" coordinatorName={state.personal.fullName}>
        <div className="h-64 animate-pulse rounded-2xl bg-navy/[0.04]" />
      </CoordinatorShell>
    );
  }

  const summary = getPayoutSummary(payouts);
  const filtered = filter === "all" ? payouts : payouts.filter((p) => p.status === filter);
  const sorted = [...filtered].sort((a, b) => new Date(b.completedDate).getTime() - new Date(a.completedDate).getTime());

  return (
    <CoordinatorShell title="Payouts" coordinatorName={state.personal.fullName}>
      <div className="flex flex-col gap-8 pb-10">
        <div>
          <h2 className="font-heading text-2xl font-bold text-navy">Payouts</h2>
          <p className="mt-1 font-body text-sm text-text-grey">
            One payout is generated automatically for every trip you complete, calculated at a fixed demo rate of{" "}
            {formatINR(DEMO_DAILY_RATE_INR)} per day.
          </p>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3">
          <Info size={16} className="mt-0.5 shrink-0 text-navy/50" />
          <p className="font-body text-xs text-navy/60">
            These are demo payout records for this session only. No actual money is transferred, and no real bank or UPI
            transfer ever occurs in this flow.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: "Total Earnings", value: formatINR(summary.totalEarnings) },
            { label: "Pending Confirmation", value: formatINR(summary.pendingAmount) },
            { label: "Paid Amount", value: formatINR(summary.paidAmount) },
            { label: "Completed Trips Paid Out", value: String(summary.completedTripsWithPayouts) },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-navy/10 bg-white p-6">
              <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{stat.label}</p>
              <p className="mt-2 font-heading text-2xl font-bold text-navy">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setFilter(f.value)}
              aria-pressed={filter === f.value}
              className={`rounded-full px-4 py-2 font-body text-sm font-medium transition-colors ${
                filter === f.value ? "bg-navy text-white" : "border border-navy/15 text-navy hover:bg-navy/5"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {sorted.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
              <Wallet size={24} />
            </span>
            <h3 className="font-heading text-lg font-semibold text-navy">
              {filter === "all" ? "No payouts yet" : `No ${FILTERS.find((f) => f.value === filter)?.label} payouts`}
            </h3>
            <p className="max-w-sm font-body text-sm text-text-grey">
              {filter === "all"
                ? "Complete a trip from My Trips and its payout will be generated automatically."
                : "Try a different filter to see other payout records."}
            </p>
            {filter === "all" && (
              <Link href="/coordinator/trips" className={buttonVariants({ variant: "accent", className: "mt-1" })}>
                Go to My Trips
              </Link>
            )}
          </div>
        ) : (
          <PayoutsList payouts={sorted} />
        )}

        {adminSimEnabled && <AdminSimulationPanel payouts={payouts} onConfirm={handleConfirmPayout} />}
      </div>
    </CoordinatorShell>
  );
}
