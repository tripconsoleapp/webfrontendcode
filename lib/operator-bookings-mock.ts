"use client";

/**
 * Operator assigned bookings — Phase 5. Same "frontend-only mock, swap
 * later" convention as lib/operator-listings-mock.ts and
 * lib/operator-onboarding.ts: one static seed array plus small getter/
 * mutator functions, persisted to sessionStorage with the same
 * seed-once-then-persist pattern (`?demo=1` seeds the fixed rows below
 * exactly once per session; after that, persisted — possibly
 * status-updated — state is authoritative regardless of the flag).
 *
 * This replaces the old `OperatorBookingSummary` / `MOCK_OPERATOR_BOOKINGS`
 * / `getOperatorBookings` that previously lived in operator-listings-mock.ts
 * with status vocabulary "assigned" | "completed". That vocabulary can't
 * express the workflow this phase requires (Confirmed -> In Progress ->
 * Completed, plus a read-only Cancelled terminal state), so it's replaced
 * outright rather than kept alongside a second, conflicting one — nothing
 * outside the Operator module imported the old names (checked before
 * removing them).
 *
 * "Upcoming" (one of the 5 booking-status FILTER options the UI exposes) is
 * deliberately NOT a 5th stored status. A booking only ever has one of 4
 * real fulfilment states (confirmed / in_progress / completed / cancelled)
 * — "Upcoming" is a derived view of "confirmed" bookings whose travel date
 * hasn't arrived yet (see `isUpcoming`/`matchesStatusFilter` below). This
 * keeps the actual status workflow exactly the 3-step ladder Phase 5 asks
 * for (plus the cancelled terminal state) while still letting operators
 * filter "what's coming up" vs. "what's confirmed and due" as separate,
 * non-overlapping buckets.
 *
 * TODO(backend): once a real booking/assignment endpoint exists, replace
 * `getOperatorBookings`/`updateBookingStatus` with real `apiFetch` calls —
 * every component reading from this module keeps working unchanged.
 */

import { BusinessType } from "./operator-onboarding";

export type BookingFulfilmentStatus = "confirmed" | "in_progress" | "completed" | "cancelled";

export const BOOKING_STATUS_LABEL: Record<BookingFulfilmentStatus, string> = {
  confirmed: "Confirmed",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const BOOKING_STATUS_BADGE_CLASS: Record<BookingFulfilmentStatus, string> = {
  confirmed: "bg-navy/10 text-navy",
  in_progress: "bg-orange/10 text-orange",
  completed: "bg-mint/40 text-navy",
  cancelled: "bg-destructive-soft text-destructive",
};

/** The only forward transitions an Operator may trigger. "cancelled" has no
 *  outgoing transitions (it's a read-only terminal state Operators cannot
 *  reach or leave by their own action in this demo) and "completed" is
 *  terminal too — there is no vocabulary here for "un-completing" a
 *  booking. This is the single source of truth both the detail dialog's
 *  available actions and `updateBookingStatus`'s guard read from, so the UI
 *  can never offer a jump it wouldn't also be willing to apply. */
const ALLOWED_TRANSITIONS: Record<BookingFulfilmentStatus, BookingFulfilmentStatus[]> = {
  confirmed: ["in_progress"],
  in_progress: ["completed"],
  completed: [],
  cancelled: [],
};

export function getNextStatuses(status: BookingFulfilmentStatus): BookingFulfilmentStatus[] {
  return ALLOWED_TRANSITIONS[status];
}

export function canTransition(from: BookingFulfilmentStatus, to: BookingFulfilmentStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export interface OperatorBooking {
  id: string;
  listingId: string;
  /** Denormalized at seed/creation time, same convention as
   *  OperatorListing's own fields — avoids every list row needing to join
   *  against the listings array just to render a name. */
  listingName: string;
  category: BusinessType;
  customerName: string;
  tripName: string;
  /** Date the booking itself was made. */
  bookingDate: string;
  /** Travel date (vehicle) / check-in date (hotel) / service date
   *  (restaurant). */
  travelDate: string;
  durationLabel?: string;
  /** Passengers (vehicle) or guests (hotel/restaurant) — label resolved by
   *  category where this is displayed, same approach as
   *  OperatorListing.availability. */
  guestCount?: number;
  /** Agreed amount — view-only everywhere in this UI; see the business
   *  rule in components/operator/booking-detail-dialog.tsx. */
  amount: number;
  status: BookingFulfilmentStatus;
  paymentStatus?: string;
  pricingBreakdown?: string;
  tripRequirements?: string;
  /** Only ever set when status is "cancelled". */
  cancellationReason?: string;
  /** Every booking in this phase is demo-seeded — there is no real
   *  booking-creation flow yet (organizers can't book an Operator listing
   *  anywhere in this codebase). Kept as a field (rather than assumed)
   *  for the same reason OperatorListing.source exists: once a real
   *  booking flow is built, those rows simply wouldn't be "demo" and the
   *  UI already knows to label the difference. */
  source: "demo";
}

const SEED_BOOKINGS: OperatorBooking[] = [
  {
    id: "booking-1",
    listingId: "listing-1",
    listingName: "AC Sleeper Coach — 40 Seater",
    category: "vehicle_provider",
    customerName: "Arjun Nair",
    tripName: "Western Ghats Expedition",
    bookingDate: "2026-10-20",
    travelDate: "2026-11-18",
    durationLabel: "3 days",
    guestCount: 40,
    amount: 32000,
    status: "confirmed",
    paymentStatus: "Paid in full",
    pricingBreakdown: "₹8,000/day × 4 days",
    source: "demo",
  },
  {
    id: "booking-2",
    listingId: "listing-2",
    listingName: "Lakeside Residency — Deluxe Rooms",
    category: "hotel",
    customerName: "Meera Pillai",
    tripName: "Heritage South Trail",
    bookingDate: "2026-10-22",
    travelDate: "2026-11-25",
    durationLabel: "2 nights",
    guestCount: 24,
    amount: 48000,
    status: "confirmed",
    paymentStatus: "Advance paid (50%)",
    tripRequirements: "Early check-in requested; vegetarian breakfast for all guests.",
    source: "demo",
  },
  {
    id: "booking-3",
    listingId: "listing-1",
    listingName: "AC Sleeper Coach — 40 Seater",
    category: "vehicle_provider",
    customerName: "Rahul Varma",
    tripName: "School Excursion",
    bookingDate: "2026-09-15",
    travelDate: "2026-10-05",
    durationLabel: "1 day",
    guestCount: 22,
    amount: 18000,
    status: "completed",
    paymentStatus: "Paid in full",
    source: "demo",
  },
  {
    id: "booking-4",
    listingId: "listing-7",
    listingName: "Spice Route Restaurant",
    category: "restaurant",
    customerName: "Anjali Thomas",
    tripName: "Industrial Expo Visit",
    bookingDate: "2026-10-29",
    travelDate: "2026-11-07",
    durationLabel: "Lunch service",
    guestCount: 45,
    amount: 20250,
    status: "in_progress",
    paymentStatus: "Paid in full",
    source: "demo",
  },
  {
    id: "booking-5",
    listingId: "listing-1",
    listingName: "AC Sleeper Coach — 40 Seater",
    category: "vehicle_provider",
    customerName: "Vishnu Kumar",
    tripName: "Sabarimala Special",
    bookingDate: "2026-06-10",
    travelDate: "2026-07-05",
    durationLabel: "2 days",
    guestCount: 32,
    amount: 15000,
    status: "cancelled",
    paymentStatus: "Refunded",
    cancellationReason: "Trip cancelled by the organizer due to low enrollment.",
    source: "demo",
  },
  {
    id: "booking-6",
    listingId: "listing-7",
    listingName: "Spice Route Restaurant",
    category: "restaurant",
    customerName: "Divya Menon",
    tripName: "Kerala Pilgrimage Tour",
    bookingDate: "2026-10-25",
    travelDate: "2026-11-06",
    durationLabel: "Dinner service",
    guestCount: 30,
    amount: 13500,
    status: "confirmed",
    paymentStatus: "Paid in full",
    source: "demo",
  },
  {
    id: "booking-7",
    listingId: "listing-2",
    listingName: "Lakeside Residency — Deluxe Rooms",
    category: "hotel",
    customerName: "Kiran Jacob",
    tripName: "Munnar Nature Retreat",
    bookingDate: "2026-08-20",
    travelDate: "2026-09-16",
    durationLabel: "3 nights",
    guestCount: 18,
    amount: 43200,
    status: "completed",
    paymentStatus: "Paid in full",
    pricingBreakdown: "₹2,400/room/night × 6 rooms × 3 nights",
    source: "demo",
  },
];

const BOOKINGS_STORAGE_KEY = "tripconsole:operator-bookings";

function readPersistedBookings(): OperatorBooking[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(BOOKINGS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as OperatorBooking[]) : null;
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writePersistedBookings(bookings: OperatorBooking[]) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    // sessionStorage unavailable — updates just won't survive a reload; the
    // in-memory state for this render still works.
  }
}

/** Same `?demo=1` seed-once-then-persist convention as
 *  lib/operator-listings-mock.ts#getOperatorListings — see that function's
 *  doc comment for the full rationale. */
export function getOperatorBookings(demo: boolean): OperatorBooking[] {
  const persisted = readPersistedBookings();
  if (persisted) return persisted;
  if (!demo) return [];
  writePersistedBookings(SEED_BOOKINGS);
  return SEED_BOOKINGS;
}

/** True only for a "confirmed" booking whose travel/check-in date hasn't
 *  arrived yet — see this module's header comment for why "Upcoming" is
 *  derived rather than stored. */
export function isUpcoming(booking: OperatorBooking, today: Date = new Date()): boolean {
  if (booking.status !== "confirmed") return false;
  const travel = new Date(`${booking.travelDate}T00:00:00`);
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return travel.getTime() > startOfToday.getTime();
}

/** Days until an upcoming booking's travel date, or null if it isn't
 *  upcoming (not confirmed, or the date has already arrived). The ONE
 *  place this is computed — components/operator/bookings-list.tsx's
 *  urgency chip and components/operator/dashboard/pending-actions-card.tsx's
 *  "departing soon" count both read this, so a booking's urgency can never
 *  disagree between the two. */
export function daysUntilDeparture(booking: OperatorBooking, today: Date = new Date()): number | null {
  if (!isUpcoming(booking, today)) return null;
  const travel = new Date(`${booking.travelDate}T00:00:00`);
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((travel.getTime() - startOfToday.getTime()) / 86400000);
}

/** True urgency, derived from the booking's own real travel date — never
 *  invented. `thresholdDays` defaults to 3, the same window the Phase 2
 *  dashboard and bookings list both use. */
export function isDepartingSoon(booking: OperatorBooking, thresholdDays = 3, today: Date = new Date()): boolean {
  const days = daysUntilDeparture(booking, today);
  return days !== null && days <= thresholdDays;
}

export type BookingFilterStatus = "all" | "confirmed" | "upcoming" | "in_progress" | "completed" | "cancelled";

/** The 5 non-"all" filter buckets are mutually exclusive and cover every
 *  booking exactly once: "confirmed" here specifically means "confirmed
 *  and already due" (NOT upcoming), so filtering by each status in turn
 *  and summing the results always equals the total — no booking can
 *  double-count under both "Confirmed" and "Upcoming". */
export function matchesStatusFilter(booking: OperatorBooking, filter: BookingFilterStatus, today: Date = new Date()): boolean {
  if (filter === "all") return true;
  if (filter === "upcoming") return isUpcoming(booking, today);
  if (filter === "confirmed") return booking.status === "confirmed" && !isUpcoming(booking, today);
  return booking.status === filter;
}

/** Patches a booking's fulfilment status. Refuses silently (returns the
 *  unchanged array) for a cancelled booking or an invalid jump — the
 *  caller (components/operator/booking-detail-dialog.tsx) only ever offers
 *  buttons for transitions `canTransition` already allows, so this is a
 *  defensive floor, not the only guard. */
export function updateBookingStatus(id: string, nextStatus: BookingFulfilmentStatus): OperatorBooking[] {
  const current = getOperatorBookings(false);
  const target = current.find((b) => b.id === id);
  if (!target || target.status === "cancelled" || !canTransition(target.status, nextStatus)) {
    return current;
  }
  const next = current.map((b) => (b.id === id ? { ...b, status: nextStatus } : b));
  writePersistedBookings(next);
  return next;
}

/** Always derived from the bookings array itself, read by both the
 *  Dashboard Overview and the Assigned Bookings page against the same
 *  `getOperatorBookings` result — their counts can never contradict each
 *  other, same guarantee as lib/operator-listings-mock.ts#getListingCounts. */
export function getBookingCounts(bookings: OperatorBooking[], today: Date = new Date()) {
  return {
    total: bookings.length,
    upcoming: bookings.filter((b) => isUpcoming(b, today)).length,
    inProgress: bookings.filter((b) => b.status === "in_progress").length,
    completed: bookings.filter((b) => b.status === "completed").length,
    cancelled: bookings.filter((b) => b.status === "cancelled").length,
  };
}
