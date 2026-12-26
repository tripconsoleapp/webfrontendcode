"use client";

import Link from "next/link";
import { Ticket } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { TripCard } from "@/components/trips/trip-card";
import { TripsEmptyState } from "@/components/trips/trips-empty-state";
import { SubmittedTripsError } from "@/components/trips/submitted-trips-error";
import { getTripStats, groupTripRows, GROUP_STATE_LABELS, type PlanTripRow } from "@/lib/plan/trips";

export function TripsView({
  trips,
  loading = false,
  onRetry,
}: {
  trips: PlanTripRow[];
  loading?: boolean;
  /** Set when the submitted trips couldn't be loaded. */
  onRetry?: () => void;
}) {
  const stats = getTripStats(trips);
  const groups = groupTripRows(trips);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-bold text-navy">My Trips</h1>
        <div className="flex items-center gap-3">
          <Link
            href="/tickets"
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-navy/5 px-4 py-2 font-body text-sm font-medium text-navy transition-colors hover:bg-navy/10"
          >
            <Ticket size={14} /> Tickets
          </Link>
          <Link href="/plan" className={buttonVariants({ variant: "accent" })}>
            + New Trip
          </Link>
        </div>
      </div>

      {onRetry && <SubmittedTripsError onRetry={onRetry} />}

      {trips.length > 0 && (
        <p className="font-body text-sm text-text-grey tabular-nums">
          {stats.total} {stats.total === 1 ? "trip" : "trips"} · {stats.upcoming} upcoming · {stats.pendingPayments}{" "}
          {stats.pendingPayments === 1 ? "pending payment" : "pending payments"}
        </p>
      )}

      {groups.length === 0 && loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-navy/[0.04]" aria-label="Loading your trips" />
      ) : groups.length === 0 ? (
        <TripsEmptyState />
      ) : (
        <div className="flex flex-col gap-8">
          {groups.map((group) => (
            <div key={group.state}>
              <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
                {GROUP_STATE_LABELS[group.state]} <span className="tabular-nums text-text-grey/70">({group.rows.length})</span>
              </p>
              <div className="mt-2 flex flex-col divide-y divide-navy/10 border-t border-navy/10">
                {group.rows.map((row) => (
                  <TripCard key={row.id} row={row} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
