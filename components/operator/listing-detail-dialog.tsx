"use client";

import { AlertTriangle, Clock3, Info, X } from "lucide-react";
import { BUSINESS_TYPE_OPTIONS, OperatorFormalVerificationLevel } from "@/lib/operator-onboarding";
import { OperatorListing, getListingVisibilityEligibility } from "@/lib/operator-listings-mock";
import { ListingStatusBadge, SampleDataTag } from "@/components/operator/listing-badges";
import { ListingVisibilityBadge } from "@/components/operator/listing-visibility-badge";
import { ListingImage } from "@/components/operator/listing-image";

const TYPE_LABEL = Object.fromEntries(BUSINESS_TYPE_OPTIONS.map((o) => [o.id, o.label]));

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

/** The primary price to show in the summary — whichever field this
 *  category's details actually have, read loosely rather than with a
 *  per-category renderer (the form itself is where the full breakdown
 *  lives; this dialog just needs one headline number). */
function primaryPrice(listing: OperatorListing): string | null {
  const details = listing.details as Record<string, unknown> | undefined;
  if (!details) return null;
  if (listing.category === "vehicle_provider" && typeof details.perDayPrice === "number") {
    return `${formatCurrency(details.perDayPrice)} / day`;
  }
  if (listing.category === "hotel" && typeof details.pricePerRoomPerNight === "number") {
    return `${formatCurrency(details.pricePerRoomPerNight)} / room / night`;
  }
  if (listing.category === "restaurant" && typeof details.pricePerPerson === "number") {
    return `${formatCurrency(details.pricePerPerson)} / person`;
  }
  return null;
}

interface ListingDetailDialogProps {
  listing: OperatorListing | null;
  formalLevel: OperatorFormalVerificationLevel;
  onClose: () => void;
}

export function ListingDetailDialog({ listing, formalLevel, onClose }: ListingDetailDialogProps) {
  if (!listing) return null;

  const details = listing.details as { description?: string } | undefined;
  const price = primaryPrice(listing);
  const visibility = getListingVisibilityEligibility(listing, formalLevel);

  return (
    <div role="dialog" aria-modal="true" aria-label="Listing details" className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 px-4">
      <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold text-navy">{listing.name}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-grey hover:bg-navy/5 hover:text-navy">
            <X size={16} />
          </button>
        </div>

        <ListingImage src={listing.imageUrl} alt="" className="mt-4 h-40 w-full" />

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <ListingStatusBadge status={listing.status} />
          <ListingVisibilityBadge listing={listing} formalLevel={formalLevel} />
          {listing.source === "demo" && <SampleDataTag />}
        </div>

        {/* Phase 8: "eligible" never means actually published anywhere —
           there is no public listing search/discovery surface in this
           app yet (see lib/operator-listings-mock.ts's header comment on
           getListingVisibilityEligibility). This disclaimer exists so
           that's never implied by the badge alone. */}
        {visibility === "eligible" && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-navy/[0.03] px-3.5 py-2.5">
            <Info size={14} className="mt-0.5 shrink-0 text-navy/50" />
            <p className="font-body text-xs text-navy/60">
              Eligible for visibility means this listing meets the demo&rsquo;s visibility rules. It does not mean the
              listing has actually been published anywhere — this demo has no public listing search yet.
            </p>
          </div>
        )}

        <dl className="mt-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Category</dt>
            <dd className="font-body text-sm text-navy">{TYPE_LABEL[listing.category]}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Location</dt>
            <dd className="font-body text-sm text-navy">{listing.location}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Availability</dt>
            <dd className="font-body text-sm text-navy">{listing.availability}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Last Updated</dt>
            <dd className="font-body text-sm text-navy">{formatDate(listing.updatedAt)}</dd>
          </div>
          {price && (
            <div className="flex items-center justify-between gap-3">
              <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Pricing</dt>
              <dd className="font-body text-sm text-navy">{price}</dd>
            </div>
          )}
        </dl>

        {details?.description && (
          <p className="mt-4 font-body text-sm text-text-grey">{details.description}</p>
        )}

        {listing.status === "pending_review" && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-orange/30 bg-orange/5 px-4 py-3">
            <Clock3 size={16} className="mt-0.5 shrink-0 text-orange" />
            <p className="font-body text-sm text-navy/80">
              This listing is awaiting admin review and is hidden from organizers until it&rsquo;s approved.
            </p>
          </div>
        )}

        {listing.status === "rejected" && listing.rejectionReason && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive-soft px-4 py-3">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-destructive" />
            <div>
              <p className="font-body text-xs font-semibold uppercase tracking-wide text-destructive">Rejection Reason</p>
              <p className="mt-1 font-body text-sm text-destructive">{listing.rejectionReason}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
