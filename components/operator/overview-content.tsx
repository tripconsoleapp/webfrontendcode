"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PlusCircle, UserCog } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { OperatorShell } from "@/components/layout/operator/operator-shell";
import { VerificationCards } from "@/components/operator/verification-cards";
import { OperatorStats } from "@/components/operator/operator-stats";
import { RecentListings } from "@/components/operator/recent-listings";
import { RecentBookings } from "@/components/operator/recent-bookings";
import { useOperatorOnboardingState } from "@/lib/use-operator-onboarding-state";
import { BUSINESS_TYPE_OPTIONS, getFormalVerificationLevel } from "@/lib/operator-onboarding";
import { getOperatorListings, getListingCounts } from "@/lib/operator-listings-mock";
import { getOperatorBookings, getBookingCounts } from "@/lib/operator-bookings-mock";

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

  return (
    <OperatorShell title="Overview" businessName={businessName}>
      <div className="flex flex-col gap-8 pb-10">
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

        <VerificationCards reviewStatus={state.verificationStatus} formalLevel={formalLevel} />

        <OperatorStats
          totalListings={counts.total}
          activeListings={counts.approved}
          pendingListings={counts.pendingReview}
          assignedBookings={bookingCounts.total}
        />

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-heading text-lg font-semibold text-navy">Recent Listings</h3>
            <Link href="/operator/listings" className="font-body text-sm font-medium text-navy underline underline-offset-4">
              View All
            </Link>
          </div>
          <RecentListings listings={listings} />
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-heading text-lg font-semibold text-navy">Recent Assigned Bookings</h3>
            <Link href="/operator/bookings" className="font-body text-sm font-medium text-navy underline underline-offset-4">
              View All
            </Link>
          </div>
          <RecentBookings bookings={bookings} />
        </div>

        {!demo && listings.length === 0 && bookings.length === 0 && (
          <p className="font-body text-xs text-text-grey">
            This account has no real listings or bookings yet — add <code className="rounded bg-navy/5 px-1 py-0.5">?demo=1</code> to
            the URL to preview the dashboard with example data.
          </p>
        )}
      </div>
    </OperatorShell>
  );
}
