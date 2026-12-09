"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Building2, CalendarClock, Clock3, PlusCircle, TrendingUp, UserCog } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { OperatorShell } from "@/components/layout/operator/operator-shell";
import { VerificationCards } from "@/components/operator/verification-cards";
import { HeroMetric } from "@/components/operator/dashboard/hero-metric";
import { MiniStat } from "@/components/operator/dashboard/mini-stat";
import { PendingActionsCard } from "@/components/operator/dashboard/pending-actions-card";
import { ListingsOverviewCard } from "@/components/operator/dashboard/listings-overview-card";
import { QuickActions } from "@/components/operator/dashboard/quick-actions";
import { RecentActivityFeed } from "@/components/operator/dashboard/recent-activity-feed";
import { useOperatorOnboardingState } from "@/lib/use-operator-onboarding-state";
import { BUSINESS_TYPE_OPTIONS, getFormalVerificationLevel } from "@/lib/operator-onboarding";
import { getOperatorListings, getListingCounts } from "@/lib/operator-listings-mock";
import { getOperatorBookings, getBookingCounts, isDepartingSoon } from "@/lib/operator-bookings-mock";

const BUSINESS_TYPE_LABEL = Object.fromEntries(BUSINESS_TYPE_OPTIONS.map((o) => [o.id, o.label]));

export function OverviewContent() {
  const { state, loaded } = useOperatorOnboardingState();
  const searchParams = useSearchParams();
  const demo = searchParams.get("demo") === "1";

  if (!loaded) {
    return <div className="mx-auto mt-24 h-64 w-full max-w-5xl animate-pulse rounded-2xl bg-navy/[0.04]" />;
  }

  if (!state) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
          <UserCog size={26} />
        </span>
        <h1 className="font-heading text-2xl font-semibold text-navy">No Operator account found</h1>
        <p className="max-w-sm font-body text-base text-text-grey">
          Complete Operator onboarding first to set up your business and see your dashboard.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Operator Onboarding
        </Link>
      </div>
    );
  }

  const listings = getOperatorListings(demo);
  const bookings = getOperatorBookings(demo);
  const counts = getListingCounts(listings);
  const bookingCounts = getBookingCounts(bookings);
  const formalLevel = getFormalVerificationLevel(state);
  const businessName = state.business.businessName;
  const firstTypeLabel = state.business.businessTypes.map((t) => BUSINESS_TYPE_LABEL[t]).join(", ");
  const departingSoonCount = bookings.filter((b) => isDepartingSoon(b)).length;
  const isEmpty = listings.length === 0 && bookings.length === 0;

  return (
    <OperatorShell title="Overview" businessName={businessName}>
      <div className="flex flex-col gap-6 pb-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-navy">Welcome back, {businessName || "Operator"}.</h2>
            <p className="mt-1 font-body text-sm text-text-grey">
              {firstTypeLabel ? `${firstTypeLabel} · ${state.business.city}` : "Let's get your business set up."}
            </p>
          </div>
          <Link href="/operator/listings/add" className={buttonVariants({ variant: "accent", className: "gap-2" })}>
            <PlusCircle size={16} /> Add Listing
          </Link>
        </div>

        {isEmpty ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-mint/40 text-navy">
              <Building2 size={24} />
            </span>
            <h3 className="font-heading text-lg font-semibold text-navy">Your dashboard is ready for its first listing</h3>
            <p className="max-w-sm font-body text-sm text-text-grey">
              Add a vehicle, hotel, or restaurant listing to start seeing business metrics, pending actions, and activity here.
            </p>
            <Link href="/operator/listings/add" className={buttonVariants({ variant: "accent", className: "mt-1 gap-2" })}>
              <PlusCircle size={16} /> Add Listing
            </Link>
            {!demo && (
              <p className="mt-2 font-body text-xs text-text-grey">
                Or add <code className="rounded bg-navy/5 px-1 py-0.5">?demo=1</code> to the URL to preview the dashboard with
                example data.
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
              <HeroMetric
                icon={Building2}
                label="Active Listings"
                value={counts.approved}
                context={`${counts.total} total · ${counts.pendingReview} pending review`}
                href="/operator/listings"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1">
                <MiniStat icon={Clock3} label="Pending Review" value={counts.pendingReview} href="/operator/listings" accent="orange" />
                <MiniStat icon={CalendarClock} label="Assigned Bookings" value={bookingCounts.total} href="/operator/bookings" accent="navy" />
                <MiniStat icon={TrendingUp} label="Upcoming Bookings" value={bookingCounts.upcoming} href="/operator/bookings" accent="mint" />
              </div>
            </div>

            <PendingActionsCard
              rejectedCount={counts.rejected}
              pendingReviewCount={counts.pendingReview}
              unverified={formalLevel === "unverified"}
              departingSoonCount={departingSoonCount}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <ListingsOverviewCard listings={listings} />
              </div>
              <QuickActions />
            </div>

            <div>
              <h3 className="mb-3 font-heading text-lg font-semibold text-navy">Recent Activity</h3>
              <RecentActivityFeed listings={listings} bookings={bookings} />
            </div>
          </>
        )}

        <div>
          <h3 className="mb-3 font-heading text-lg font-semibold text-navy">Account &amp; Verification</h3>
          <VerificationCards reviewStatus={state.verificationStatus} formalLevel={formalLevel} />
        </div>
      </div>
    </OperatorShell>
  );
}
