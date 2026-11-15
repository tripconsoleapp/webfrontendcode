import { cn } from "@/lib/cn";
import { ListingStatus, LISTING_STATUS_LABEL, LISTING_STATUS_BADGE_CLASS } from "@/lib/operator-listings-mock";

export function ListingStatusBadge({ status, className }: { status: ListingStatus; className?: string }) {
  return (
    <span className={cn("inline-flex w-fit shrink-0 rounded-full px-2.5 py-1 font-body text-xs font-semibold", LISTING_STATUS_BADGE_CLASS[status], className)}>
      {LISTING_STATUS_LABEL[status]}
    </span>
  );
}

/** Task 8: every listing in this phase is demo-seeded data — this tag
 *  makes that visible wherever a listing is shown, rather than letting a
 *  realistic-looking row be mistaken for a real backend record. Once a
 *  real creation flow exists, an operator-created row simply wouldn't
 *  render this (see OperatorListing.source in lib/operator-listings-mock.ts). */
export function SampleDataTag() {
  return (
    <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-navy/15 px-2 py-0.5 font-body text-[10px] font-semibold uppercase tracking-wide text-text-grey">
      Sample
    </span>
  );
}
