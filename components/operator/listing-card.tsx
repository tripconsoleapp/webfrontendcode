"use client";

import { MapPin } from "lucide-react";
import { cn } from "@/lib/cn";
import { BUSINESS_TYPE_OPTIONS, OperatorFormalVerificationLevel } from "@/lib/operator-onboarding";
import { OperatorListing, ListingStatus, getListingPrimaryPrice } from "@/lib/operator-listings-mock";
import { ListingStatusBadge, SampleDataTag } from "@/components/operator/listing-badges";
import { ListingVisibilityBadge } from "@/components/operator/listing-visibility-badge";
import { ListingImage } from "@/components/operator/listing-image";
import { ListingActionsMenu } from "@/components/operator/listing-actions-menu";

const TYPE_LABEL = Object.fromEntries(BUSINESS_TYPE_OPTIONS.map((o) => [o.id, o.label]));

/** One accent color per status, carried as a left border/top bar on the
 *  card — the visual differentiation the Phase 2 brief calls for, distinct
 *  from (and in addition to) the text badge: Draft neutral grey, Pending
 *  Review orange, Approved/live mint, Rejected red. */
const STATUS_ACCENT: Record<ListingStatus, string> = {
  draft: "bg-navy/20",
  pending_review: "bg-orange",
  approved: "bg-mint",
  rejected: "bg-destructive",
};

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

interface ListingCardProps {
  listing: OperatorListing;
  formalLevel: OperatorFormalVerificationLevel;
  onView: (listing: OperatorListing) => void;
  onEdit: (listing: OperatorListing) => void;
  onDelete: (listing: OperatorListing) => void;
}

export function ListingCard({ listing, formalLevel, onView, onEdit, onDelete }: ListingCardProps) {
  const price = getListingPrimaryPrice(listing);

  return (
    <div
      className="group flex flex-col overflow-hidden rounded-2xl border border-navy/10 bg-white transition-shadow hover:shadow-[var(--tc-shadow-card-hover)]"
      style={{ boxShadow: "var(--tc-shadow-card)" }}
    >
      <div className={cn("h-1 w-full shrink-0", STATUS_ACCENT[listing.status])} />

      <button type="button" onClick={() => onView(listing)} className="relative aspect-[4/3] w-full shrink-0 text-left">
        <ListingImage src={listing.imageUrl} alt="" className="h-full w-full rounded-none" />
        <span className="absolute left-2.5 top-2.5">
          <ListingStatusBadge status={listing.status} className="bg-white/95 shadow-sm" />
        </span>
        {listing.source === "demo" && (
          <span className="absolute right-2.5 top-2.5">
            <SampleDataTag />
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-body text-[11px] font-semibold uppercase tracking-wide text-text-grey">{TYPE_LABEL[listing.category]}</p>
            <button type="button" onClick={() => onView(listing)} className="text-left">
              <h3 className="mt-0.5 truncate font-heading text-base font-semibold text-navy hover:underline">{listing.name}</h3>
            </button>
          </div>
          <ListingActionsMenu listing={listing} onView={onView} onEdit={onEdit} onDelete={onDelete} />
        </div>

        <p className="flex items-center gap-1 font-body text-xs text-text-grey">
          <MapPin size={12} className="shrink-0 text-navy/40" /> {listing.location}
        </p>

        <div className="mt-auto border-t border-navy/10 pt-3">
          <ListingVisibilityBadge listing={listing} formalLevel={formalLevel} />
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="min-w-0 truncate font-heading text-sm font-bold text-navy">{price ?? listing.availability}</p>
            <p className="shrink-0 font-body text-[11px] text-text-grey">Updated {formatDate(listing.updatedAt)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
