import Link from "next/link";
import { ListChecks, PlusCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { BUSINESS_TYPE_OPTIONS } from "@/lib/operator-onboarding";
import { OperatorListing, LISTING_STATUS_LABEL, LISTING_STATUS_BADGE_CLASS } from "@/lib/operator-listings-mock";

const TYPE_LABEL = Object.fromEntries(BUSINESS_TYPE_OPTIONS.map((o) => [o.id, o.label]));

export function RecentListings({ listings }: { listings: OperatorListing[] }) {
  if (listings.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white px-6 py-14 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-mint/40 text-navy">
          <ListChecks size={24} />
        </span>
        <h3 className="font-heading text-lg font-semibold text-navy">No listings yet</h3>
        <p className="max-w-sm font-body text-sm text-text-grey">
          Add your first vehicle, hotel, or restaurant listing to start appearing in organizer searches.
        </p>
        <Link href="/operator/listings/add" className={buttonVariants({ variant: "accent", className: "mt-2 gap-2" })}>
          <PlusCircle size={16} /> Add Listing
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col divide-y divide-navy/10 rounded-2xl border border-navy/10 bg-white">
      {listings
        .slice()
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 5)
        .map((listing) => (
        <div key={listing.id} className="flex items-center justify-between gap-3 px-5 py-4">
          <div className="min-w-0">
            <p className="truncate font-body text-sm font-semibold text-navy">{listing.name}</p>
            <p className="mt-0.5 font-body text-xs text-text-grey">{TYPE_LABEL[listing.category]}</p>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-1 font-body text-xs font-semibold ${LISTING_STATUS_BADGE_CLASS[listing.status]}`}>
            {LISTING_STATUS_LABEL[listing.status]}
          </span>
        </div>
      ))}
    </div>
  );
}
