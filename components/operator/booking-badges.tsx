import { cn } from "@/lib/cn";
import { OperatorBooking, BookingFulfilmentStatus, BOOKING_STATUS_LABEL, BOOKING_STATUS_BADGE_CLASS, isUpcoming } from "@/lib/operator-bookings-mock";

/** Shows "Upcoming" instead of "Confirmed" for a confirmed booking whose
 *  travel date hasn't arrived yet — same derived-label approach used by
 *  RecentBookings, kept in one place so the badge never disagrees between
 *  the list, the cards, and the detail dialog. */
export function BookingStatusBadge({ booking, className }: { booking: OperatorBooking; className?: string }) {
  const label = isUpcoming(booking) ? "Upcoming" : BOOKING_STATUS_LABEL[booking.status];
  const badgeClass: Record<BookingFulfilmentStatus, string> = BOOKING_STATUS_BADGE_CLASS;
  return (
    <span className={cn("inline-flex w-fit shrink-0 rounded-full px-2.5 py-1 font-body text-xs font-semibold", badgeClass[booking.status], className)}>
      {label}
    </span>
  );
}

/** Reuses the exact same visual treatment as listing-badges.tsx's
 *  SampleDataTag — every booking in this phase is demo-seeded (see
 *  lib/operator-bookings-mock.ts's header comment), so this always renders
 *  today, but the field/check stays in place for when a real booking flow
 *  exists. */
export function BookingSampleTag() {
  return (
    <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-navy/15 px-2 py-0.5 font-body text-[10px] font-semibold uppercase tracking-wide text-text-grey">
      Sample
    </span>
  );
}
