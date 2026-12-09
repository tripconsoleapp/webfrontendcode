"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ClipboardList, Search, UserCog, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CoordinatorShell } from "@/components/layout/coordinator/coordinator-shell";
import { useCoordinatorOnboardingState } from "@/lib/use-coordinator-onboarding-state";
import { getCoordinatorOnboarding } from "@/lib/coordinator-onboarding";
import { getVerificationRecords, getAssignmentEligibility } from "@/lib/coordinator-verification-mock";
import {
  CoordinatorAssignment,
  TripType,
  getAvailableAssignments,
  acceptAssignment,
  declineAssignment,
  hasActedOnAssignment,
  isAssignmentAcceptable,
  getAssignmentLockReason,
} from "@/lib/coordinator-assignments-mock";
import { AssignmentCard } from "@/components/coordinator/assignments/assignment-card";
import { AssignmentDetailDialog } from "@/components/coordinator/assignments/assignment-detail-dialog";
import { StatusUpdateBanner } from "@/components/operator/status-update-banner";

const TYPE_TABS: { id: "all" | TripType; label: string }[] = [
  { id: "all", label: "All" },
  { id: "ordinary", label: "Ordinary Trips" },
  { id: "school", label: "School Trips" },
];

/**
 * /coordinator/assignments — Task 4: "Available Assignments" page.
 * Eligibility is computed fresh from the SAME centralized
 * `getAssignmentEligibility` every other Coordinator page uses (Phase
 * 11), never a parallel rule. Accept re-checks it again at the moment of
 * confirmation (see handleAccept), not just at display time.
 */
export function AssignmentsContent() {
  const { state, loaded } = useCoordinatorOnboardingState();

  const [assignments, setAssignments] = useState<CoordinatorAssignment[] | null>(null);
  const [typeFilter, setTypeFilter] = useState<"all" | TripType>("all");
  const [search, setSearch] = useState("");
  const [viewingAssignment, setViewingAssignment] = useState<CoordinatorAssignment | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [acceptError, setAcceptError] = useState<string | null>(null);

  useEffect(() => {
    if (loaded && state && state.step === "complete") {
      setAssignments(getAvailableAssignments());
    }
  }, [loaded, state]);

  const filtered = useMemo(() => {
    if (!assignments) return [];
    const needle = search.trim().toLowerCase();
    return assignments
      .filter((a) => typeFilter === "all" || a.tripType === typeFilter)
      .filter((a) => !needle || a.title.toLowerCase().includes(needle) || a.destination.toLowerCase().includes(needle))
      .sort((a, b) => a.departureDate.localeCompare(b.departureDate));
  }, [assignments, typeFilter, search]);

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
          Complete Field Coordinator onboarding first to see available assignments.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Field Coordinator Onboarding
        </Link>
      </div>
    );
  }

  if (assignments === null) {
    return (
      <CoordinatorShell title="Available Assignments" coordinatorName={state.personal.fullName}>
        <div className="h-64 animate-pulse rounded-2xl bg-navy/[0.04]" />
      </CoordinatorShell>
    );
  }

  // Recomputed on every render from the live, persisted verification
  // record — this is the exact same call handleAccept makes again at the
  // moment of confirmation, so what's displayed and what's enforced can
  // never disagree.
  const eligibility = getAssignmentEligibility(state.verificationStatus, getVerificationRecords());
  const hasAnyAssignments = assignments.length > 0;
  const hasFiltersApplied = typeFilter !== "all" || search.trim().length > 0;

  function handleAccept(assignment: CoordinatorAssignment): boolean {
    // Task 2/6: recheck eligibility AND duplicate-acceptance at the exact
    // moment of acceptance. Critically, this re-reads the onboarding
    // record straight from sessionStorage via getCoordinatorOnboarding()
    // rather than using the `state` React state captured at mount —
    // `useCoordinatorOnboardingState` only reads storage once, so the
    // closed-over `state.verificationStatus` can be stale by the time
    // Accept is actually clicked. Verified live: downgrading verification
    // status via sessionStorage while a detail dialog was already open
    // (simulating a level change between display and the accept click)
    // was correctly caught and blocked only once this fresh read replaced
    // the stale `state` reference.
    const liveOnboarding = getCoordinatorOnboarding();
    const freshEligibility = getAssignmentEligibility(liveOnboarding?.verificationStatus ?? "unverified", getVerificationRecords());
    if (!isAssignmentAcceptable(assignment, freshEligibility)) {
      setSuccessMessage(null);
      setAcceptError(getAssignmentLockReason(assignment, freshEligibility) ?? "You're no longer eligible to accept this assignment.");
      return false;
    }
    if (hasActedOnAssignment(assignment.id)) {
      // Defensive duplicate-acceptance guard — acceptAssignment() itself
      // already refuses silently, but surface it here too rather than
      // claiming success for an action that didn't actually change
      // anything.
      setAcceptError("This assignment has already been acted on.");
      return false;
    }
    acceptAssignment(assignment.id);
    setAcceptError(null);
    setAssignments((prev) => (prev ? prev.filter((a) => a.id !== assignment.id) : prev));
    setSuccessMessage(`"${assignment.title}" accepted. It now appears in My Trips.`);
    return true;
  }

  function handleDecline(assignment: CoordinatorAssignment) {
    declineAssignment(assignment.id);
    setAssignments((prev) => (prev ? prev.filter((a) => a.id !== assignment.id) : prev));
    setSuccessMessage(`"${assignment.title}" declined.`);
  }

  return (
    <CoordinatorShell title="Available Assignments" coordinatorName={state.personal.fullName}>
      <div className="flex flex-col gap-6 pb-10">
        <div>
          <h2 className="font-heading text-2xl font-bold text-navy">Available Assignments</h2>
          <p className="mt-1 font-body text-sm text-text-grey">
            These are fictional demo assignments for testing this flow — not real bookings. Eligibility depends on your
            current verification level.
          </p>
        </div>

        <StatusUpdateBanner message={successMessage} onDismiss={() => setSuccessMessage(null)} />

        {acceptError && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-destructive/20 bg-destructive-soft px-4 py-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle size={18} className="shrink-0 text-destructive" />
              <p className="font-body text-sm font-medium text-destructive">{acceptError}</p>
            </div>
            <button type="button" onClick={() => setAcceptError(null)} aria-label="Dismiss" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-destructive/60 hover:bg-destructive/10 hover:text-destructive">
              <X size={14} />
            </button>
          </div>
        )}

        <div className="flex flex-col gap-4 rounded-2xl border border-navy/10 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {TYPE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded-full px-3.5 py-2 font-body text-sm font-medium transition-colors ${
                  typeFilter === tab.id ? "bg-orange text-white" : "text-navy/70 hover:bg-navy/5"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy/40" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or destination"
              className="w-full min-w-[220px] rounded-xl border border-navy/10 bg-white py-2.5 pl-8 pr-3 font-body text-sm text-navy focus:border-navy/30 focus:outline-none"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-mint/40 text-navy">
              <ClipboardList size={24} />
            </span>
            <h3 className="font-heading text-lg font-semibold text-navy">
              {hasAnyAssignments ? "No assignments match your filters" : "No assignments available right now"}
            </h3>
            <p className="max-w-sm font-body text-sm text-text-grey">
              {hasAnyAssignments
                ? "Try a different category or search term."
                : "New demo assignments will appear here when available."}
            </p>
            {hasAnyAssignments && hasFiltersApplied && (
              <button
                type="button"
                onClick={() => {
                  setTypeFilter("all");
                  setSearch("");
                }}
                className="font-body text-sm font-semibold text-orange underline underline-offset-2"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filtered.map((assignment) => (
              <AssignmentCard
                key={assignment.id}
                assignment={assignment}
                eligible={isAssignmentAcceptable(assignment, eligibility)}
                lockReason={getAssignmentLockReason(assignment, eligibility)}
                onView={(a) => {
                  setViewingAssignment(a);
                  setAcceptError(null);
                }}
                onAccept={handleAccept}
                onDecline={handleDecline}
              />
            ))}
          </div>
        )}
      </div>

      <AssignmentDetailDialog
        assignment={viewingAssignment}
        eligible={viewingAssignment ? isAssignmentAcceptable(viewingAssignment, eligibility) : false}
        lockReason={viewingAssignment ? getAssignmentLockReason(viewingAssignment, eligibility) : null}
        acceptError={acceptError}
        onClose={() => {
          setViewingAssignment(null);
          setAcceptError(null);
        }}
        onAccept={handleAccept}
        onDecline={handleDecline}
      />
    </CoordinatorShell>
  );
}
