"use client";

import { Eye, Pencil, Trash2 } from "lucide-react";
import { BUSINESS_TYPE_OPTIONS, OperatorFormalVerificationLevel } from "@/lib/operator-onboarding";
import { OperatorListing } from "@/lib/operator-listings-mock";
import { ListingStatusBadge, SampleDataTag } from "@/components/operator/listing-badges";
import { ListingVisibilityBadge } from "@/components/operator/listing-visibility-badge";
import { ListingImage } from "@/components/operator/listing-image";

const TYPE_LABEL = Object.fromEntries(BUSINESS_TYPE_OPTIONS.map((o) => [o.id, o.label]));

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

interface ListingsListProps {
  listings: OperatorListing[];
  formalLevel: OperatorFormalVerificationLevel;
  onView: (listing: OperatorListing) => void;
  onEdit: (listing: OperatorListing) => void;
  onDelete: (listing: OperatorListing) => void;
}

function Actions({ listing, onView, onEdit, onDelete }: { listing: OperatorListing } & Pick<ListingsListProps, "onView" | "onEdit" | "onDelete">) {
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={() => onView(listing)} aria-label={`View ${listing.name}`} title="View details" className="flex h-8 w-8 items-center justify-center rounded-lg text-navy/60 hover:bg-navy/5 hover:text-navy">
        <Eye size={15} />
      </button>
      <button type="button" onClick={() => onEdit(listing)} aria-label={`Edit ${listing.name}`} title="Edit" className="flex h-8 w-8 items-center justify-center rounded-lg text-navy/60 hover:bg-navy/5 hover:text-navy">
        <Pencil size={15} />
      </button>
      {listing.status === "draft" && (
        <button type="button" onClick={() => onDelete(listing)} aria-label={`Delete ${listing.name}`} title="Delete draft" className="flex h-8 w-8 items-center justify-center rounded-lg text-destructive/70 hover:bg-destructive-soft hover:text-destructive">
          <Trash2 size={15} />
        </button>
      )}
    </div>
  );
}

/** A real `<table>` on desktop, a stacked card list on mobile/tablet —
 *  Task 5 asks for both, and nothing elsewhere in this app already does
 *  this dual-rendering split (components/wallet/transaction-list.tsx is
 *  table-only), so this is a new pattern rather than a reused one. */
export function ListingsList({ listings, formalLevel, onView, onEdit, onDelete }: ListingsListProps) {
  return (
    <>
      <div className="hidden rounded-2xl border border-navy/10 bg-white md:block">
        {/* overflow-x-auto (not overflow-hidden) — at tablet widths the
           columns don't fit; this scrolls instead of silently clipping
           the Updated/Actions columns (and their action buttons) out of
           reach, which plain overflow-hidden would do. */}
        <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-left">
          <thead className="border-b border-navy/10 bg-navy/[0.02]">
            <tr>
              <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Listing</th>
              <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Location</th>
              <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Status</th>
              <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Visibility</th>
              <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Availability</th>
              <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Updated</th>
              <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {listings.map((listing) => (
              <tr key={listing.id}>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <ListingImage src={listing.imageUrl} alt="" className="h-11 w-11" />
                    <div className="min-w-0">
                      <p className="truncate font-body text-sm font-semibold text-navy">{listing.name}</p>
                      <p className="mt-0.5 font-body text-xs text-text-grey">{TYPE_LABEL[listing.category]}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4 font-body text-sm text-text-grey">{listing.location}</td>
                <td className="px-5 py-4">
                  <div className="flex flex-col items-start gap-1">
                    <ListingStatusBadge status={listing.status} />
                    {listing.source === "demo" && <SampleDataTag />}
                  </div>
                </td>
                <td className="px-5 py-4">
                  <ListingVisibilityBadge listing={listing} formalLevel={formalLevel} />
                </td>
                <td className="px-5 py-4 font-body text-sm text-text-grey">{listing.availability}</td>
                <td className="px-5 py-4 font-body text-sm text-text-grey">{formatDate(listing.updatedAt)}</td>
                <td className="px-5 py-4">
                  <Actions listing={listing} onView={onView} onEdit={onEdit} onDelete={onDelete} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      <div className="flex flex-col gap-4 md:hidden">
        {listings.map((listing) => (
          <div key={listing.id} className="rounded-2xl border border-navy/10 bg-white p-4">
            <div className="flex items-start gap-3">
              <ListingImage src={listing.imageUrl} alt="" className="h-14 w-14" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-body text-sm font-semibold text-navy">{listing.name}</p>
                <p className="mt-0.5 font-body text-xs text-text-grey">{TYPE_LABEL[listing.category]} &middot; {listing.location}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <ListingStatusBadge status={listing.status} />
                  {listing.source === "demo" && <SampleDataTag />}
                </div>
                <div className="mt-1.5">
                  <ListingVisibilityBadge listing={listing} formalLevel={formalLevel} />
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-navy/10 pt-3">
              <div className="font-body text-xs text-text-grey">
                {listing.availability} &middot; Updated {formatDate(listing.updatedAt)}
              </div>
              <Actions listing={listing} onView={onView} onEdit={onEdit} onDelete={onDelete} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
