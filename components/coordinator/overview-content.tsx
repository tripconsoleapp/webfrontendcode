"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock3,
  Globe,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCog,
  Wallet,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CoordinatorShell } from "@/components/layout/coordinator/coordinator-shell";
import { useCoordinatorOnboardingState } from "@/lib/use-coordinator-onboarding-state";
import {
  getVerificationRecords,
  isLevel1Complete,
  isLevel2Complete,
  getAssignmentEligibility,
} from "@/lib/coordinator-verification-mock";
import { getAvailableAssignments, getAcceptedAssignments } from "@/lib/coordinator-assignments-mock";
import { getTripExecution } from "@/lib/coordinator-trip-execution-mock";
import { getIncidents, getIncidentCounts } from "@/lib/coordinator-incidents-mock";
import { syncPayoutsForCompletedTrips, getPayoutSummary, formatINR } from "@/lib/coordinator-payouts-mock";

const LEVEL_LABEL: Record<string, string> = {
  unverified: "Unverified",
  basic_verified: "Basic Verified",
  fully_verified: "Fully Verified",
};

/** The full Coordinator dashboard — replaces the Phase 9 placeholder.
 *  Every value here is read straight from the one onboarding record
 *  (lib/coordinator-onboarding.ts, key `tripconsole:coordinator-onboarding`)
 *  — there is no second Coordinator data source, and no real assignment/
 *  trip backend exists yet, so the 4 summary cards are honestly zero
 *  rather than inventing sample data (Task 2: "do not invent actual
 *  bookings or assignments"). */
export function OverviewContent() {
  const { state, loaded } = useCoordinatorOnboardingState();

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
          Complete Field Coordinator onboarding first to see your dashboard.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Field Coordinator Onboarding
        </Link>
      </div>
    );
  }

  const { personal, preferences, phoneVerified, verificationStatus } = state;
  const allLanguages = [...preferences.languages, ...(preferences.otherLanguage ? [preferences.otherLanguage] : [])];

  // Phase 11: Task 7 — dashboard and the Verification page must show the
  // same level/completion/eligibility, so this reads from the exact same
  // lib/coordinator-verification-mock.ts functions the Verification page
  // itself uses, never a separate or re-derived calculation.
  const verificationRecords = getVerificationRecords();
  const level1Done = isLevel1Complete(verificationRecords);
  const level2Done = isLevel2Complete(verificationRecords);
  const eligibility = getAssignmentEligibility(verificationStatus, verificationRecords);

  // Phase 13: Task 7 — real counts, derived live from the same Phase 12
  // assignment store and Phase 13 execution store every other
  // Coordinator page reads, never a hardcoded or separately-tracked
  // number that could drift out of sync with what's actually stored.
  const availableCount = getAvailableAssignments().length;
  const acceptedTrips = getAcceptedAssignments();
  const executionsById = Object.fromEntries(acceptedTrips.map((t) => [t.id, getTripExecution(t.id)]));
  const upcomingCount = acceptedTrips.filter((t) => executionsById[t.id].status === "upcoming").length;
  const ongoingTrips = acceptedTrips.filter((t) => executionsById[t.id].status === "ongoing");
  const ongoingCount = ongoingTrips.length;
  const completedCount = acceptedTrips.filter((t) => executionsById[t.id].status === "completed").length;

  // Phase 14: Task 8 — real counts from lib/coordinator-incidents-mock.ts,
  // never hardcoded, surfaced as one compact card rather than more stat
  // tiles so the dashboard doesn't get cluttered.
  const incidentCounts = getIncidentCounts(getIncidents());

  // Phase 15: Task 8 — real totals from lib/coordinator-payouts-mock.ts.
  // Backfilling/generating payouts for newly-Completed trips is also done
  // here (not just on the Payouts page) so the dashboard numbers are
  // correct even if the Coordinator never visits /coordinator/payouts —
  // syncPayoutsForCompletedTrips's own duplicate guard makes this safe to
  // call on every dashboard load.
  const payoutRecords = syncPayoutsForCompletedTrips(acceptedTrips, executionsById);
  const payoutSummary = getPayoutSummary(payoutRecords);

  const STATS = [
    { label: "Available Assignments", value: availableCount },
    { label: "Upcoming Trips", value: upcomingCount },
    { label: "Active Trips", value: ongoingCount },
    { label: "Completed Trips", value: completedCount },
  ];

  return (
    <CoordinatorShell title="Overview" coordinatorName={personal.fullName}>
      <div className="flex flex-col gap-8 pb-10">
        <div>
          <h2 className="font-heading text-2xl font-bold text-navy">Welcome back, {personal.fullName}.</h2>
          <p className="mt-1 font-body text-sm text-text-grey">{personal.city}</p>
        </div>

        {/* Verification notice — every registered Coordinator starts
           Unverified and this is never hidden or softened; once verified
           further, the notice still makes clear onboarding alone never
           grants anything beyond it. */}
        <div className="flex flex-col gap-3 rounded-2xl border border-orange/30 bg-orange/5 p-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <Clock3 size={20} className="mt-0.5 shrink-0 text-orange" />
            <div>
              <h3 className="font-heading text-base font-semibold text-navy">
                {verificationStatus === "fully_verified" ? "Verification level" : "Additional verification required"}
              </h3>
              <p className="mt-1 max-w-xl font-body text-sm text-navy/80">
                {verificationStatus === "unverified" &&
                  "You've completed initial registration, but your account is still Unverified. You'll need to complete additional verification before accepting eligible assignments — and school-trip assignments require a higher verification level still."}
                {verificationStatus === "basic_verified" &&
                  "You're Basic Verified and may accept ordinary assignments. School-trip assignments require Level 2 — submit a valid PCC or Institutional Reference Letter to become eligible."}
                {verificationStatus === "fully_verified" &&
                  "You're Fully Verified for both ordinary and school-trip assignments, as long as your Level 2 document stays valid."}
              </p>
            </div>
          </div>
          <Link href="/coordinator/verification" className={buttonVariants({ variant: "accent", className: "shrink-0" })}>
            View Verification Status
          </Link>
        </div>

        {/* Ongoing-trip shortcut — Task 7: "If an ongoing trip exists, show
           a useful shortcut to continue its checklist." */}
        {ongoingCount > 0 && (
          <div className="flex flex-col gap-3 rounded-2xl border border-mint/50 bg-mint/15 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-heading text-base font-semibold text-navy">
                {ongoingCount === 1 ? "You have a trip in progress" : `You have ${ongoingCount} trips in progress`}
              </h3>
              <p className="mt-1 font-body text-sm text-navy/80">
                {ongoingTrips[0].title} is Ongoing — continue its execution checklist in My Trips.
              </p>
            </div>
            <Link href="/coordinator/trips" className={buttonVariants({ variant: "accent", className: "shrink-0" })}>
              Continue Checklist
            </Link>
          </div>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {STATS.map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-navy/10 bg-white p-6">
              <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{stat.label}</p>
              <p className="mt-2 font-heading text-2xl font-bold text-navy">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Profile summary */}
          <div className="rounded-2xl border border-navy/10 bg-white p-6">
            <h3 className="font-heading text-lg font-semibold text-navy">Profile Summary</h3>
            <dl className="mt-4 flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <MapPin size={16} className="mt-0.5 shrink-0 text-navy/40" />
                <div>
                  <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">City</dt>
                  <dd className="font-body text-sm text-navy">{personal.city}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                {phoneVerified ? (
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-navy" />
                ) : (
                  <Circle size={16} className="mt-0.5 shrink-0 text-navy/30" />
                )}
                <div>
                  <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Phone Verification</dt>
                  <dd className="font-body text-sm text-navy">{phoneVerified ? `Verified · +91 ${personal.phone}` : "Not verified"}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Globe size={16} className="mt-0.5 shrink-0 text-navy/40" />
                <div>
                  <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Languages Known</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {allLanguages.map((lang) => (
                      <span key={lang} className="rounded-full bg-mint/30 px-2.5 py-0.5 font-body text-xs font-semibold text-navy">
                        {lang}
                      </span>
                    ))}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <GraduationCap size={16} className="mt-0.5 shrink-0 text-navy/40" />
                <div>
                  <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">School-Trip Willingness</dt>
                  <dd className="font-body text-sm text-navy">{preferences.willingForSchoolTrips ? "Yes" : "No"}</dd>
                </div>
              </div>
            </dl>
          </div>

          {/* Verification status card */}
          <div className="rounded-2xl border border-navy/10 bg-white p-6">
            <div className="flex items-center gap-2.5">
              <ShieldCheck size={18} className="text-navy/50" />
              <h3 className="font-heading text-lg font-semibold text-navy">Verification Status</h3>
            </div>
            <span className="mt-3 inline-flex w-fit items-center rounded-full bg-navy/10 px-3 py-1 font-body text-sm font-semibold text-navy">
              {LEVEL_LABEL[verificationStatus]}
            </span>
            <dl className="mt-3 flex flex-col gap-2">
              <div className="flex items-center gap-2 font-body text-sm text-navy">
                {level1Done ? <CheckCircle2 size={14} className="shrink-0 text-navy" /> : <Circle size={14} className="shrink-0 text-navy/30" />}
                Level 1 (Basic Verified) requirements complete
              </div>
              <div className="flex items-center gap-2 font-body text-sm text-navy">
                {level2Done ? <CheckCircle2 size={14} className="shrink-0 text-navy" /> : <Circle size={14} className="shrink-0 text-navy/30" />}
                Level 2 (Fully Verified) requirement complete
              </div>
              <div className="flex items-center gap-2 font-body text-sm text-navy">
                {eligibility.canAcceptSchoolTripAssignments ? <CheckCircle2 size={14} className="shrink-0 text-navy" /> : <Circle size={14} className="shrink-0 text-navy/30" />}
                School-trip assignment eligible
              </div>
            </dl>
            <p className="mt-3 font-body text-sm text-text-grey">
              This level can only change through TripConsole admin review — never from this page.
            </p>
            <Link href="/coordinator/verification" className="mt-4 inline-block font-body text-sm font-semibold text-orange underline underline-offset-2">
              Learn more about verification
            </Link>
          </div>
        </div>

        {/* Incident reports summary — Phase 14, Task 8. One compact card,
           never more than this, so the dashboard doesn't get cluttered. */}
        <div className="rounded-2xl border border-navy/10 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle size={18} className="text-navy/50" />
              <h3 className="font-heading text-lg font-semibold text-navy">Incident Reports</h3>
            </div>
            <Link href="/coordinator/incidents" className="font-body text-sm font-semibold text-orange underline underline-offset-2">
              View Incident History
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Total Reported", value: incidentCounts.total },
              { label: "Submitted", value: incidentCounts.submitted },
              { label: "Under Review", value: incidentCounts.underReview },
              { label: "Resolved", value: incidentCounts.resolved },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl bg-navy/[0.03] px-3 py-2.5 text-center">
                <p className="font-heading text-xl font-bold text-navy">{stat.value}</p>
                <p className="font-body text-xs text-text-grey">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Payouts summary — Phase 15, Task 8. One compact card, values
           always derived from lib/coordinator-payouts-mock.ts, never
           hardcoded. */}
        <div className="rounded-2xl border border-navy/10 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Wallet size={18} className="text-navy/50" />
              <h3 className="font-heading text-lg font-semibold text-navy">Payouts</h3>
            </div>
            <Link href="/coordinator/payouts" className="font-body text-sm font-semibold text-orange underline underline-offset-2">
              View Payouts
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-navy/[0.03] px-3 py-2.5 text-center">
              <p className="font-heading text-xl font-bold text-navy">{formatINR(payoutSummary.pendingAmount)}</p>
              <p className="font-body text-xs text-text-grey">Pending Confirmation</p>
            </div>
            <div className="rounded-xl bg-navy/[0.03] px-3 py-2.5 text-center">
              <p className="font-heading text-xl font-bold text-navy">{formatINR(payoutSummary.paidAmount)}</p>
              <p className="font-body text-xs text-text-grey">Paid Amount</p>
            </div>
          </div>
          <p className="mt-3 font-body text-xs text-text-grey">Demo payout records only — no actual money is transferred.</p>
        </div>

        {/* Assignment overview */}
        <div>
          <h3 className="mb-3 font-heading text-lg font-semibold text-navy">Assignment Overview</h3>
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white px-6 py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
              <ClipboardList size={24} />
            </span>
            {availableCount > 0 ? (
              <>
                <h4 className="font-heading text-lg font-semibold text-navy">
                  {availableCount} assignment{availableCount === 1 ? "" : "s"} available
                </h4>
                <p className="max-w-sm font-body text-sm text-text-grey">Review and accept eligible assignments.</p>
                <Link href="/coordinator/assignments" className="font-body text-sm font-semibold text-orange underline underline-offset-2">
                  View Available Assignments
                </Link>
              </>
            ) : (
              <>
                <h4 className="font-heading text-lg font-semibold text-navy">No assignments available yet</h4>
                <p className="max-w-sm font-body text-sm text-text-grey">
                  Assignments will appear here once they&rsquo;re available and your account meets the required
                  verification criteria.
                </p>
              </>
            )}
          </div>
        </div>

        {/* Upcoming trips */}
        <div>
          <h3 className="mb-3 font-heading text-lg font-semibold text-navy">Upcoming Trips</h3>
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white px-6 py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
              <MapPin size={24} />
            </span>
            {upcomingCount > 0 ? (
              <>
                <h4 className="font-heading text-lg font-semibold text-navy">
                  {upcomingCount} upcoming trip{upcomingCount === 1 ? "" : "s"}
                </h4>
                <p className="max-w-sm font-body text-sm text-text-grey">View and start them from My Trips.</p>
                <Link href="/coordinator/trips" className="font-body text-sm font-semibold text-orange underline underline-offset-2">
                  View My Trips
                </Link>
              </>
            ) : (
              <>
                <h4 className="font-heading text-lg font-semibold text-navy">No upcoming trips</h4>
                <p className="max-w-sm font-body text-sm text-text-grey">Trips you&rsquo;re assigned to will show up here.</p>
              </>
            )}
          </div>
        </div>

        {/* Recent activity */}
        <div>
          <h3 className="mb-3 font-heading text-lg font-semibold text-navy">Recent Activity</h3>
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white px-6 py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
              <Sparkles size={24} />
            </span>
            <h4 className="font-heading text-lg font-semibold text-navy">Nothing to show yet</h4>
            <p className="max-w-sm font-body text-sm text-text-grey">
              Activity like assignment updates and verification progress will appear here.
            </p>
          </div>
        </div>
      </div>
    </CoordinatorShell>
  );
}
