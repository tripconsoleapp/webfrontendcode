import { ClipboardCheck } from "lucide-react";
import { OperatorBooking, BOOKING_STATUS_LABEL, BOOKING_STATUS_BADGE_CLASS, isUpcoming } from "@/lib/operator-bookings-mock";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function RecentBookings({ bookings }: { bookings: OperatorBooking[] }) {
  if (bookings.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white px-6 py-14 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
          <ClipboardCheck size={24} />
        </span>
        <h3 className="font-heading text-lg font-semibold text-navy">No bookings assigned yet</h3>
        <p className="max-w-sm font-body text-sm text-text-grey">
          Once an organizer books one of your verified listings, it will show up here.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col divide-y divide-navy/10 rounded-2xl border border-navy/10 bg-white">
      {bookings
        .slice()
        .sort((a, b) => b.travelDate.localeCompare(a.travelDate))
        .slice(0, 5)
        .map((booking) => (
          <div key={booking.id} className="flex items-center justify-between gap-3 px-5 py-4">
            <div className="min-w-0">
              <p className="truncate font-body text-sm font-semibold text-navy">{booking.tripName}</p>
              <p className="mt-0.5 truncate font-body text-xs text-text-grey">
                {booking.listingName} &middot; {formatDate(booking.travelDate)}
              </p>
            </div>
            <span className={`shrink-0 rounded-full px-2.5 py-1 font-body text-xs font-semibold ${BOOKING_STATUS_BADGE_CLASS[booking.status]}`}>
              {isUpcoming(booking) ? "Upcoming" : BOOKING_STATUS_LABEL[booking.status]}
            </span>
          </div>
        ))}
    </div>
  );
}
