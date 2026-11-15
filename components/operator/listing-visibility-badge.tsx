import { cn } from "@/lib/cn";
import { OperatorFormalVerificationLevel } from "@/lib/operator-onboarding";
import {
  OperatorListing,
  getListingVisibilityEligibility,
  LISTING_VISIBILITY_LABEL,
  LISTING_VISIBILITY_BADGE_CLASS,
} from "@/lib/operator-listings-mock";

/** The ONE place a listing row/card/dialog renders the Phase 8 visibility
 *  indicator — always via `getListingVisibilityEligibility` (the single
 *  source of truth in lib/operator-listings-mock.ts), never by comparing
 *  `listing.status`/`formalLevel` locally. Reused by both ListingsList and
 *  ListingDetailDialog so the same listing can never show two different
 *  verdicts in two places. */
export function ListingVisibilityBadge({
  listing,
  formalLevel,
  className,
}: {
  listing: Pick<OperatorListing, "status">;
  formalLevel: OperatorFormalVerificationLevel;
  className?: string;
}) {
  const eligibility = getListingVisibilityEligibility(listing, formalLevel);
  return (
    <span className={cn("inline-flex w-fit shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 font-body text-xs font-semibold", LISTING_VISIBILITY_BADGE_CLASS[eligibility], className)}>
      {LISTING_VISIBILITY_LABEL[eligibility]}
    </span>
  );
}
