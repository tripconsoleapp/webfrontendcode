"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Clock3, Info, X } from "lucide-react";
import { BUSINESS_TYPE_OPTIONS } from "@/lib/operator-onboarding";
import { OperatorListing } from "@/lib/operator-listings-mock";
import { OperatorBooking, BookingFulfilmentStatus, BOOKING_STATUS_LABEL, getNextStatuses, isUpcoming } from "@/lib/operator-bookings-mock";
import { BookingStatusBadge, BookingSampleTag } from "@/components/operator/booking-badges";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ListingImage } from "@/components/operator/listing-image";

const TYPE_LABEL = Object.fromEntries(BUSINESS_TYPE_OPTIONS.map((o) => [o.id, o.label]));

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function guestLabel(booking: OperatorBooking): string | null {
  if (booking.guestCount === undefined) return null;
  return booking.category === "vehicle_provider" ? `${booking.guestCount} passengers` : `${booking.guestCount} guests`;
}

const NEXT_ACTION_LABEL: Record<string, string> = {
  in_progress: "Mark as In Progress",
  completed: "Mark as Completed",
};

interface BookingDetailDialogProps {
  booking: OperatorBooking | null;
  listings: OperatorListing[];
  onClose: () => void;
  onUpdateStatus: (id: string, next: "in_progress" | "completed") => void;
}

/**
 * IMPORTANT BUSINESS RULE (Phase 5, Task 5): the agreed amount below is
 * rendered as plain read-only text in a <dd> — there is no input, no edit
 * button, and no code path anywhere in this dialog that can change
 * `booking.amount`. Operators can view the price, never modify it.
 *
 * Fulfilment status is the only thing this dialog lets an Operator change,
 * and only forward, one step at a time, via `getNextStatuses` (never a
 * free-form status picker) — a cancelled or completed booking has no next
 * steps, so no action button renders for either.
 */
export function BookingDetailDialog({ booking, listings, onClose, onUpdateStatus }: BookingDetailDialogProps) {
  const [confirmingComplete, setConfirmingComplete] = useState(false);

  if (!booking) return null;

  const listing = listings.find((l) => l.id === booking.listingId);
  const listingDetails = listing?.details as { description?: string } | undefined;
  const nextStatuses = getNextStatuses(booking.status);
  const guests = guestLabel(booking);

  // `getNextStatuses` only ever returns "in_progress" or "completed" (see
  // its ALLOWED_TRANSITIONS table) — this narrows the wider
  // BookingFulfilmentStatus type from that lookup to what onUpdateStatus
  // actually accepts, rather than widening onUpdateStatus's own signature
  // to a status it would never legitimately receive.
  function handleAction(next: BookingFulfilmentStatus) {
    if (next !== "in_progress" && next !== "completed") return;
    if (next === "completed") {
      setConfirmingComplete(true);
      return;
    }
    onUpdateStatus(booking!.id, next);
  }

  function confirmComplete() {
    onUpdateStatus(booking!.id, "completed");
    setConfirmingComplete(false);
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={`Booking ${booking.id} details`} className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 px-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-semibold text-navy">{booking.id}</h2>
            <p className="mt-0.5 font-body text-sm text-text-grey">{booking.listingName}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-grey hover:bg-navy/5 hover:text-navy">
            <X size={16} />
          </button>
        </div>

        {listing?.imageUrl && <ListingImage src={listing.imageUrl} alt="" className="mt-4 h-36 w-full" />}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <BookingStatusBadge booking={booking} />
          {booking.source === "demo" && <BookingSampleTag />}
        </div>

        <section className="mt-5">
          <h3 className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Booking Information</h3>
          <dl className="mt-2 flex flex-col gap-2.5">
            <Row label="Booking ID" value={booking.id} />
            <Row label="Status" value={isUpcoming(booking) ? "Upcoming" : BOOKING_STATUS_LABEL[booking.status]} />
            <Row label="Booking Date" value={formatDate(booking.bookingDate)} />
            <Row label="Travel / Check-in Date" value={formatDate(booking.travelDate)} />
            {booking.durationLabel && <Row label="Duration" value={booking.durationLabel} />}
            <Row label="Service Category" value={TYPE_LABEL[booking.category]} />
          </dl>
        </section>

        <section className="mt-5">
          <h3 className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Customer &amp; Trip Information</h3>
          <dl className="mt-2 flex flex-col gap-2.5">
            <Row label="Customer Name" value={booking.customerName} />
            <Row label="Trip Name" value={booking.tripName} />
            {guests && <Row label="Passengers / Guests" value={guests} />}
          </dl>
          {booking.tripRequirements && (
            <p className="mt-2.5 rounded-xl bg-navy/[0.03] px-3.5 py-2.5 font-body text-sm text-navy/80">{booking.tripRequirements}</p>
          )}
        </section>

        <section className="mt-5">
          <h3 className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Service Information</h3>
          <dl className="mt-2 flex flex-col gap-2.5">
            <Row label="Assigned Listing" value={booking.listingName} />
            {listing && <Row label="Location" value={listing.location} />}
          </dl>
          {listingDetails?.description && <p className="mt-2.5 font-body text-sm text-text-grey">{listingDetails.description}</p>}
        </section>

        <section className="mt-5">
          <h3 className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Pricing</h3>
          <dl className="mt-2 flex flex-col gap-2.5">
            <Row label="Agreed Booking Amount" value={formatCurrency(booking.amount)} emphasize />
            {booking.pricingBreakdown && <Row label="Breakdown" value={booking.pricingBreakdown} />}
            {booking.paymentStatus && <Row label="Payment Status" value={booking.paymentStatus} />}
          </dl>
          <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-navy/[0.03] px-3.5 py-2.5">
            <Info size={14} className="mt-0.5 shrink-0 text-navy/50" />
            <p className="font-body text-xs text-navy/60">This amount was agreed at booking and can&rsquo;t be changed here.</p>
          </div>
        </section>

        <section className="mt-5 border-t border-navy/10 pt-5">
          <h3 className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Fulfilment Status</h3>

          {booking.status === "cancelled" && (
            <div className="mt-2.5 flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive-soft px-4 py-3">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-destructive" />
              <div>
                <p className="font-body text-sm font-semibold text-destructive">This booking was cancelled.</p>
                {booking.cancellationReason && <p className="mt-1 font-body text-sm text-destructive/90">{booking.cancellationReason}</p>}
                <p className="mt-1 font-body text-xs text-destructive/70">No further action can be taken on a cancelled booking.</p>
              </div>
            </div>
          )}

          {booking.status === "completed" && (
            <div className="mt-2.5 flex items-start gap-2.5 rounded-xl border border-mint/50 bg-mint/20 px-4 py-3">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-navy" />
              <p className="font-body text-sm text-navy/80">This booking is complete. No further status changes are available.</p>
            </div>
          )}

          {booking.status !== "cancelled" && booking.status !== "completed" && (
            <div className="mt-2.5 flex flex-col gap-2.5">
              {isUpcoming(booking) && (
                <div className="flex items-start gap-2.5 rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3">
                  <Clock3 size={16} className="mt-0.5 shrink-0 text-navy/50" />
                  <p className="font-body text-sm text-navy/70">
                    This booking is confirmed and upcoming. You can mark it In Progress once service begins.
                  </p>
                </div>
              )}
              {nextStatuses.map((next) => (
                <Button key={next} type="button" variant="accent" onClick={() => handleAction(next)}>
                  {NEXT_ACTION_LABEL[next]}
                </Button>
              ))}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmingComplete}
        title="Mark this booking Completed?"
        description="This confirms the service has been fully delivered. This cannot be undone."
        confirmLabel="Mark Completed"
        onConfirm={confirmComplete}
        onCancel={() => setConfirmingComplete(false)}
      />
    </div>
  );
}

function Row({ label, value, emphasize }: { label: string; value: string; emphasize?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{label}</dt>
      <dd className={`text-right font-body text-sm ${emphasize ? "font-semibold text-navy" : "text-navy"}`}>{value}</dd>
    </div>
  );
}
