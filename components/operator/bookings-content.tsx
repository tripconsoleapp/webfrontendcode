"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarClock, Search, UserCog } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { OperatorShell } from "@/components/layout/operator/operator-shell";
import { useOperatorOnboardingState } from "@/lib/use-operator-onboarding-state";
import { BusinessType } from "@/lib/operator-onboarding";
import { getOperatorListings } from "@/lib/operator-listings-mock";
import {
  OperatorBooking,
  BookingFilterStatus,
  getOperatorBookings,
  getBookingCounts,
  matchesStatusFilter,
  updateBookingStatus,
} from "@/lib/operator-bookings-mock";
import { BookingsList } from "@/components/operator/bookings-list";
import { BookingDetailDialog } from "@/components/operator/booking-detail-dialog";
import { StatusUpdateBanner } from "@/components/operator/status-update-banner";

const CATEGORY_TABS: { id: "all" | BusinessType; label: string }[] = [
  { id: "all", label: "All" },
  { id: "vehicle_provider", label: "Vehicles" },
  { id: "hotel", label: "Hotels" },
  { id: "restaurant", label: "Restaurants" },
];

const STATUS_OPTIONS: { id: BookingFilterStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "confirmed", label: "Confirmed" },
  { id: "upcoming", label: "Upcoming" },
  { id: "in_progress", label: "In Progress" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

export function BookingsContent() {
  const { state, loaded } = useOperatorOnboardingState();
  const searchParams = useSearchParams();
  const demo = searchParams.get("demo") === "1";

  const [bookings, setBookings] = useState<OperatorBooking[] | null>(null);
  const [category, setCategory] = useState<"all" | BusinessType>("all");
  const [status, setStatus] = useState<BookingFilterStatus>("all");
  const [search, setSearch] = useState("");
  const [viewingBooking, setViewingBooking] = useState<OperatorBooking | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (loaded && state) setBookings(getOperatorBookings(demo));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, state, demo]);

  // Listings loaded the same way as the My Listings page — the detail
  // dialog uses this to resolve a booking's location/description. Bookings
  // and listings are two independent persisted collections, so this reads
  // listings regardless of whether the booking seed has run yet.
  const listings = useMemo(() => (loaded && state ? getOperatorListings(demo) : []), [loaded, state, demo]);

  const filtered = useMemo(() => {
    if (!bookings) return [];
    const needle = search.trim().toLowerCase();
    return bookings
      .filter((b) => category === "all" || b.category === category)
      .filter((b) => matchesStatusFilter(b, status))
      .filter(
        (b) =>
          !needle ||
          b.id.toLowerCase().includes(needle) ||
          b.customerName.toLowerCase().includes(needle) ||
          b.tripName.toLowerCase().includes(needle) ||
          b.listingName.toLowerCase().includes(needle)
      )
      .sort((a, b) => b.travelDate.localeCompare(a.travelDate));
  }, [bookings, category, status, search]);

  if (!loaded) {
    return <div className="mx-auto mt-24 h-64 w-full max-w-5xl animate-pulse rounded-2xl bg-navy/[0.04]" />;
  }

  if (!state) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
          <UserCog size={26} />
        </span>
        <h1 className="font-heading text-2xl font-semibold text-navy">No Operator account found</h1>
        <p className="max-w-sm font-body text-base text-text-grey">
          Complete Operator onboarding first to set up your business and see your assigned bookings.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Operator Onboarding
        </Link>
      </div>
    );
  }

  if (bookings === null) {
    return (
      <OperatorShell title="Assigned Bookings" businessName={state.business.businessName}>
        <div className="h-64 animate-pulse rounded-2xl bg-navy/[0.04]" />
      </OperatorShell>
    );
  }

  const counts = getBookingCounts(bookings);
  const hasAnyBookings = bookings.length > 0;
  const hasFiltersApplied = category !== "all" || status !== "all" || search.trim().length > 0;

  function handleUpdateStatus(id: string, next: "in_progress" | "completed") {
    const updated = updateBookingStatus(id, next);
    setBookings(updated);
    setViewingBooking(updated.find((b) => b.id === id) ?? null);
    setSuccessMessage(next === "in_progress" ? "Booking marked In Progress." : "Booking marked Completed.");
  }

  return (
    <OperatorShell title="Assigned Bookings" businessName={state.business.businessName}>
      <div className="flex flex-col gap-6 pb-10">
        <div>
          <h2 className="font-heading text-2xl font-bold text-navy">Assigned Bookings</h2>
          <p className="mt-1 font-body text-sm text-text-grey">
            Bookings organizers have made against your approved listings — track fulfilment status here.
          </p>
        </div>

        <StatusUpdateBanner message={successMessage} onDismiss={() => setSuccessMessage(null)} />

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: "Total Bookings", value: counts.total },
            { label: "Upcoming", value: counts.upcoming },
            { label: "In Progress", value: counts.inProgress },
            { label: "Completed", value: counts.completed },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-navy/10 bg-white p-6">
              <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{stat.label}</p>
              <p className="mt-2 font-heading text-2xl font-bold text-navy">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-navy/10 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`rounded-full px-3.5 py-2 font-body text-sm font-medium transition-colors ${
                  category === tab.id ? "bg-navy text-white" : "text-navy/70 hover:bg-navy/5"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as BookingFilterStatus)}
              className="rounded-xl border border-navy/10 bg-white px-3 py-2.5 font-body text-sm text-navy focus:border-navy/30 focus:outline-none"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy/40" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search booking ID, customer, trip, or listing"
                className="w-full min-w-[220px] rounded-xl border border-navy/10 bg-white py-2.5 pl-8 pr-3 font-body text-sm text-navy focus:border-navy/30 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-mint/40 text-navy">
              <CalendarClock size={24} />
            </span>
            <h3 className="font-heading text-lg font-semibold text-navy">
              {hasAnyBookings ? "No bookings match your filters" : "No bookings assigned yet"}
            </h3>
            <p className="max-w-sm font-body text-sm text-text-grey">
              {hasAnyBookings
                ? "Try a different category, status, or search term."
                : "Once an organizer books one of your verified listings, it will show up here."}
            </p>
            {hasAnyBookings && hasFiltersApplied && (
              <button
                type="button"
                onClick={() => {
                  setCategory("all");
                  setStatus("all");
                  setSearch("");
                }}
                className="font-body text-sm font-semibold text-orange underline underline-offset-2"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <BookingsList bookings={filtered} onView={setViewingBooking} />
        )}

        {!demo && !hasAnyBookings && (
          <p className="font-body text-xs text-text-grey">
            Add <code className="rounded bg-navy/5 px-1 py-0.5">?demo=1</code> to the URL to preview this page with example
            bookings.
          </p>
        )}
      </div>

      <BookingDetailDialog
        booking={viewingBooking}
        listings={listings}
        onClose={() => setViewingBooking(null)}
        onUpdateStatus={handleUpdateStatus}
      />
    </OperatorShell>
  );
}
