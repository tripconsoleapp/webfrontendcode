"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { OperatorListing } from "@/lib/operator-listings-mock";

export interface ListingEditValues {
  name: string;
  location: string;
  availability: string;
}

interface ListingEditDialogProps {
  listing: OperatorListing | null;
  onClose: () => void;
  onSave: (id: string, values: ListingEditValues, resubmit: boolean) => void;
}

/**
 * A lightweight "quick edit" — name/location/availability only, not the
 * full category-specific structured-pricing form (explicitly out of
 * scope this phase). What matters here is the resubmission rule: editing
 * an "approved" listing always forces it back to "pending_review" so it
 * disappears from organizer search until an admin re-approves it — this
 * is called out, not silent, via the warning banner and the button label
 * itself (see Task 6's "clearly represent that behaviour in the demo").
 * Draft/Pending Review/Rejected listings have nothing to protect against
 * yet, so editing them just saves normally.
 */
export function ListingEditDialog({ listing, onClose, onSave }: ListingEditDialogProps) {
  const [values, setValues] = useState<ListingEditValues>({ name: "", location: "", availability: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof ListingEditValues, string>>>({});

  useEffect(() => {
    if (listing) setValues({ name: listing.name, location: listing.location, availability: listing.availability });
  }, [listing]);

  if (!listing) return null;

  const willResubmit = listing.status === "approved";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: typeof errors = {};
    if (!values.name.trim()) nextErrors.name = "Name is required.";
    if (!values.location.trim()) nextErrors.location = "Location is required.";
    if (!values.availability.trim()) nextErrors.availability = "Availability is required.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onSave(listing!.id, values, willResubmit);
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={`Edit ${listing.name}`} className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 px-4">
      <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold text-navy">Edit Listing</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-grey hover:bg-navy/5 hover:text-navy">
            <X size={16} />
          </button>
        </div>

        {willResubmit && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-orange/30 bg-orange/5 px-4 py-3">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-orange" />
            <p className="font-body text-sm text-navy/80">
              This listing is currently <span className="font-semibold">Approved</span>. Saving changes will resubmit it for
              review — it will be hidden from organizers again until re-approved.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-4">
          <Input label="Listing Name" value={values.name} onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))} error={errors.name} />
          <Input label="Location" value={values.location} onChange={(e) => setValues((v) => ({ ...v, location: e.target.value }))} error={errors.location} />
          <Input
            label="Availability"
            value={values.availability}
            onChange={(e) => setValues((v) => ({ ...v, availability: e.target.value }))}
            error={errors.availability}
            hint='E.g. "40 seats", "18 rooms", "Seats up to 80"'
          />

          <div className="mt-1 flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 rounded-full border border-navy/15 py-2.5 font-body text-sm font-medium text-navy hover:bg-navy/5">
              Cancel
            </button>
            <Button type="submit" variant="accent" className="flex-1">
              {willResubmit ? "Save & Resubmit for Review" : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
