"use client";

import { OperatorFormalVerificationLevel } from "@/lib/operator-onboarding";
import { OperatorListing } from "@/lib/operator-listings-mock";
import { ListingCard } from "@/components/operator/listing-card";

interface ListingsListProps {
  listings: OperatorListing[];
  formalLevel: OperatorFormalVerificationLevel;
  onView: (listing: OperatorListing) => void;
  onEdit: (listing: OperatorListing) => void;
  onDelete: (listing: OperatorListing) => void;
}

/** Phase 2 (Operator Business Console redesign) — a responsive card grid
 *  (3 columns desktop / 2 tablet / 1 mobile), replacing the previous
 *  table(desktop)+stacked-card(mobile) split with one consistent
 *  presentation at every breakpoint. */
export function ListingsList({ listings, formalLevel, onView, onEdit, onDelete }: ListingsListProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {listings.map((listing) => (
        <ListingCard key={listing.id} listing={listing} formalLevel={formalLevel} onView={onView} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </div>
  );
}
