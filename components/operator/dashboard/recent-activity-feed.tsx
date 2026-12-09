import { CalendarPlus, ClipboardList, Inbox } from "lucide-react";
import { BUSINESS_TYPE_OPTIONS } from "@/lib/operator-onboarding";
import { OperatorListing, LISTING_STATUS_LABEL, LISTING_STATUS_BADGE_CLASS } from "@/lib/operator-listings-mock";
import { OperatorBooking, BOOKING_STATUS_LABEL, BOOKING_STATUS_BADGE_CLASS, isUpcoming } from "@/lib/operator-bookings-mock";

const TYPE_LABEL = Object.fromEntries(BUSINESS_TYPE_OPTIONS.map((o) => [o.id, o.label]));

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

type ActivityEntry =
  | { kind: "listing"; date: string; listing: OperatorListing }
  | { kind: "booking"; date: string; booking: OperatorBooking };

/** Phase 2 (Operator Business Console redesign) — "a meaningful recent
 *  activity section, using only existing available data." There is no
 *  activity-log data model in this app, so this merges the two collections
 *  that already carry a real timestamp — a listing's own `updatedAt` and a
 *  booking's own `bookingDate` — into one chronological feed. Nothing is
 *  persisted or invented; this is a pure, read-only derivation of data
 *  components elsewhere already read. */
export function RecentActivityFeed({ listings, bookings }: { listings: OperatorListing[]; bookings: OperatorBooking[] }) {
  const entries: ActivityEntry[] = [
    ...listings.map((listing): ActivityEntry => ({ kind: "listing", date: listing.updatedAt, listing })),
    ...bookings.map((booking): ActivityEntry => ({ kind: "booking", date: booking.bookingDate, booking })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white px-6 py-14 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
          <Inbox size={24} />
        </span>
        <h3 className="font-heading text-lg font-semibold text-navy">No recent activity</h3>
        <p className="max-w-sm font-body text-sm text-text-grey">Listing updates and new bookings will show up here.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col divide-y divide-navy/10 rounded-2xl border border-navy/10 bg-white" style={{ boxShadow: "var(--tc-shadow-card)" }}>
      {entries.map((entry) =>
        entry.kind === "listing" ? (
          <div key={`listing-${entry.listing.id}`} className="flex items-center gap-3 px-5 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy/5 text-navy">
              <ClipboardList size={15} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-body text-sm font-medium text-navy">{entry.listing.name}</p>
              <p className="mt-0.5 font-body text-xs text-text-grey">
                {TYPE_LABEL[entry.listing.category]} listing &middot; updated {formatDate(entry.listing.updatedAt)}
              </p>
            </div>
            <span className={`shrink-0 rounded-full px-2.5 py-1 font-body text-xs font-semibold ${LISTING_STATUS_BADGE_CLASS[entry.listing.status]}`}>
              {LISTING_STATUS_LABEL[entry.listing.status]}
            </span>
          </div>
        ) : (
          <div key={`booking-${entry.booking.id}`} className="flex items-center gap-3 px-5 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange/10 text-orange">
              <CalendarPlus size={15} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-body text-sm font-medium text-navy">
                New booking &middot; {entry.booking.tripName}
              </p>
              <p className="mt-0.5 truncate font-body text-xs text-text-grey">
                {entry.booking.listingName} &middot; booked {formatDate(entry.booking.bookingDate)}
              </p>
            </div>
            <span className={`shrink-0 rounded-full px-2.5 py-1 font-body text-xs font-semibold ${BOOKING_STATUS_BADGE_CLASS[entry.booking.status]}`}>
              {isUpcoming(entry.booking) ? "Upcoming" : BOOKING_STATUS_LABEL[entry.booking.status]}
            </span>
          </div>
        )
      )}
    </div>
  );
}
