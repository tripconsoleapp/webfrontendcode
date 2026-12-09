"use client";

import { Eye } from "lucide-react";
import { cn } from "@/lib/cn";
import { BUSINESS_TYPE_OPTIONS } from "@/lib/operator-onboarding";
import { OperatorBooking, BookingFulfilmentStatus, daysUntilDeparture } from "@/lib/operator-bookings-mock";
import { BookingStatusBadge, BookingSampleTag } from "@/components/operator/booking-badges";

const TYPE_LABEL = Object.fromEntries(BUSINESS_TYPE_OPTIONS.map((o) => [o.id, o.label]));

/** One accent color per fulfilment status, carried as a left border on
 *  each row/card — the strong visual status indicator the Phase 2 brief
 *  calls for, in addition to (not instead of) the text badge. */
const STATUS_ACCENT: Record<BookingFulfilmentStatus, string> = {
  confirmed: "border-l-navy/30",
  in_progress: "border-l-orange",
  completed: "border-l-mint",
  cancelled: "border-l-destructive/40",
};

function UrgencyChip({ booking, className }: { booking: OperatorBooking; className?: string }) {
  const days = daysUntilDeparture(booking);
  if (days === null || days > 3) return null;
  return (
    <span className={cn("inline-flex w-fit shrink-0 items-center rounded-full bg-orange/10 px-2 py-0.5 font-body text-[11px] font-semibold text-orange", className)}>
      {days === 0 ? "Departs today" : days === 1 ? "Departs tomorrow" : `Departs in ${days}d`}
    </span>
  );
}

/** "Passengers" for a vehicle booking, "Guests" for hotel/restaurant — same
 *  category-dependent-label approach as OperatorListing.availability. */
function guestLabel(booking: OperatorBooking): string {
  if (booking.guestCount === undefined) return "—";
  return booking.category === "vehicle_provider" ? `${booking.guestCount} passengers` : `${booking.guestCount} guests`;
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

interface BookingsListProps {
  bookings: OperatorBooking[];
  onView: (booking: OperatorBooking) => void;
}

/** A real `<table>` on desktop, stacked cards on mobile/tablet — same dual-
 *  rendering split already established by components/operator/listings-list.tsx
 *  (Phase 3), including its `overflow-x-auto` fix for not clipping the
 *  Actions column at tablet widths. */
export function BookingsList({ bookings, onView }: BookingsListProps) {
  return (
    <>
      <div className="hidden rounded-2xl border border-navy/10 bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left">
            <thead className="border-b border-navy/10 bg-navy/[0.02]">
              <tr>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Booking</th>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Customer &amp; Trip</th>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Travel Date</th>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Guests</th>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Amount</th>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Status</th>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {bookings.map((booking) => (
                <tr key={booking.id} className={cn("border-l-4 transition-colors hover:bg-navy/[0.015]", STATUS_ACCENT[booking.status])}>
                  <td className="px-5 py-4">
                    <p className="font-body text-sm font-semibold text-navy">{booking.id}</p>
                    <p className="mt-0.5 truncate font-body text-xs text-text-grey">
                      {booking.listingName} &middot; {TYPE_LABEL[booking.category]}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-body text-sm text-navy">{booking.customerName}</p>
                    <p className="mt-0.5 font-body text-xs text-text-grey">{booking.tripName}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-body text-sm text-navy">{formatDate(booking.travelDate)}</p>
                    {booking.durationLabel && <p className="mt-0.5 font-body text-xs text-text-grey">{booking.durationLabel}</p>}
                    <UrgencyChip booking={booking} className="mt-1" />
                  </td>
                  <td className="px-5 py-4 font-body text-sm text-text-grey">{guestLabel(booking)}</td>
                  <td className="px-5 py-4 font-body text-sm text-navy">{formatCurrency(booking.amount)}</td>
                  <td className="px-5 py-4">
                    <div className="flex flex-col items-start gap-1">
                      <BookingStatusBadge booking={booking} />
                      {booking.source === "demo" && <BookingSampleTag />}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => onView(booking)}
                      aria-label={`View details for ${booking.id}`}
                      title="View details"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-navy/60 hover:bg-navy/5 hover:text-navy"
                    >
                      <Eye size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-col gap-4 md:hidden">
        {bookings.map((booking) => (
          <div key={booking.id} className={cn("rounded-2xl border border-l-4 border-navy/10 bg-white p-4", STATUS_ACCENT[booking.status])}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-body text-sm font-semibold text-navy">{booking.id}</p>
                <p className="mt-0.5 truncate font-body text-xs text-text-grey">
                  {booking.listingName} &middot; {TYPE_LABEL[booking.category]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onView(booking)}
                aria-label={`View details for ${booking.id}`}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-navy/60 hover:bg-navy/5 hover:text-navy"
              >
                <Eye size={16} />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <BookingStatusBadge booking={booking} />
              {booking.source === "demo" && <BookingSampleTag />}
              <UrgencyChip booking={booking} />
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-navy/10 pt-3">
              <div>
                <dt className="font-body text-[11px] font-semibold uppercase tracking-wide text-text-grey">Customer</dt>
                <dd className="font-body text-sm text-navy">{booking.customerName}</dd>
              </div>
              <div>
                <dt className="font-body text-[11px] font-semibold uppercase tracking-wide text-text-grey">Trip</dt>
                <dd className="truncate font-body text-sm text-navy">{booking.tripName}</dd>
              </div>
              <div>
                <dt className="font-body text-[11px] font-semibold uppercase tracking-wide text-text-grey">Travel Date</dt>
                <dd className="font-body text-sm text-navy">{formatDate(booking.travelDate)}</dd>
              </div>
              <div>
                <dt className="font-body text-[11px] font-semibold uppercase tracking-wide text-text-grey">Amount</dt>
                <dd className="font-body text-sm text-navy">{formatCurrency(booking.amount)}</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
    </>
  );
}
