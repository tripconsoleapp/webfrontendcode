"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Info } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { BackendTripReview } from "@/components/admin/backend-trip-review";
import { DemoOnlyNotice, FilterButton, InboxRequestBoard, ReasonField, formatAdminDate } from "@/components/admin/inbox-requests";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { appendAuditEntry } from "@/lib/admin/audit-log";
import { hasPermission } from "@/lib/admin/roles";
import { ADMIN_BACKEND_MODE, type AdminSession } from "@/lib/admin/session";
import { cancelInboxBooking, decideInboxRequest, formatInr, useDemoInbox, type BookingKind, type InboxBooking, type InboxRequest, type TripSection } from "@/lib/demo-inbox";

/**
 * Trips & Bookings. Demo mode:
 * - Trip verification: an Organizer's submitted cost snapshot, sent from
 *   the website's Admin Verification step. The Organizer sees the result
 *   there and can pay once it is approved.
 * - Bookings: hotel, restaurant, vehicle, activity and KSRTC bookings
 *   made on the website. They are confirmed at payment; an admin can
 *   cancel one with a reason.
 */

const SECTION_LABEL: Record<TripSection, string> = {
  vehicle: "Transport",
  hotel: "Hotel",
  restaurant: "Meals",
  activities: "Activities",
  passengers: "Passenger details",
};

const BOOKING_KIND_LABEL: Record<BookingKind, string> = {
  hotel: "Hotel",
  restaurant: "Restaurant",
  vehicle: "Vehicle",
  activity: "Activity",
  ksrtc: "KSRTC",
};

function TripDecision({ request, session }: { request: InboxRequest; session: AdminSession }) {
  const [reason, setReason] = useState("");
  const [section, setSection] = useState<TripSection>("vehicle");
  if (request.status !== "pending") return null;
  if (!hasPermission(session.roles, "bookings.change_status")) {
    return <p className="mt-6 rounded-xl bg-navy/[0.03] p-3 font-body text-sm text-navy">Your role can view trips but not decide them.</p>;
  }

  const decide = (status: "approved" | "info_requested") => {
    const text = reason.trim() || (status === "approved" ? "Trip details and pricing checked." : "");
    if (!text) return;
    decideInboxRequest(request.id, { status, reason: text, byName: session.name, at: new Date().toISOString(), affectedSection: status === "info_requested" ? section : undefined });
    appendAuditEntry({
      actorId: session.id,
      actorName: session.name,
      actorRoles: session.roles,
      action: status === "approved" ? "trip.approve" : "trip.request_changes",
      target: `Trip: ${request.title}`,
      reason: status === "approved" ? text : `${SECTION_LABEL[section]}: ${text}`,
    });
  };

  return (
    <div className="mt-6">
      <ReasonField
        id="trip-reason"
        label="Note to the organizer"
        value={reason}
        onChange={setReason}
        placeholder="Required to request changes, e.g. Transport capacity is below the number of travellers."
      />
      <label className="mt-3 flex items-center gap-2 font-body text-sm text-navy">
        Section to fix
        <select value={section} onChange={(e) => setSection(e.target.value as TripSection)} className="rounded-lg border border-navy/15 px-2 py-1 font-body text-sm">
          {(Object.keys(SECTION_LABEL) as TripSection[]).map((s) => (
            <option key={s} value={s}>
              {SECTION_LABEL[s]}
            </option>
          ))}
        </select>
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="accent" size="sm" onClick={() => decide("approved")} className="gap-1.5">
          <CheckCircle2 size={15} /> Approve trip cost
        </Button>
        <Button variant="outline" size="sm" onClick={() => decide("info_requested")} disabled={!reason.trim()} className="gap-1.5 disabled:opacity-40">
          <Info size={15} /> Request changes
        </Button>
      </div>
      <p className="mt-2 font-body text-xs text-text-grey">Approval unlocks payment for the organizer.</p>
    </div>
  );
}

function BookingRow({ booking, session }: { booking: InboxBooking; session: AdminSession }) {
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const canChange = hasPermission(session.roles, "bookings.change_status");

  const cancel = () => {
    if (!reason.trim()) return;
    cancelInboxBooking(booking.reference, reason.trim());
    appendAuditEntry({
      actorId: session.id,
      actorName: session.name,
      actorRoles: session.roles,
      action: "booking.cancel",
      target: `${BOOKING_KIND_LABEL[booking.kind]} booking ${booking.reference}`,
      reason: reason.trim(),
    });
    setCancelling(false);
  };

  return (
    <li className="rounded-2xl border border-navy/10 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
            {BOOKING_KIND_LABEL[booking.kind]} · {booking.reference}
            {!booking.sample && <span className="ml-2 rounded-full bg-mint px-2 py-0.5 normal-case text-navy">From website</span>}
          </p>
          <p className="mt-0.5 font-body text-sm font-semibold text-navy">{booking.title}</p>
          <p className="font-body text-xs text-text-grey">
            {booking.location} · {booking.serviceDate} · {booking.quantity}
          </p>
          <p className="font-body text-xs text-text-grey">
            {booking.customer} · {booking.contact} · booked {formatAdminDate(booking.createdAt)}
          </p>
          {booking.cancelReason && <p className="mt-1 font-body text-xs text-red-700">Cancelled: {booking.cancelReason}</p>}
        </div>
        <div className="flex flex-col items-end gap-2">
          <p className="font-heading text-base font-bold text-navy">{formatInr(booking.amount)}</p>
          <span className={cn("rounded-full px-2.5 py-0.5 font-body text-xs font-semibold", booking.status === "confirmed" ? "bg-mint text-navy" : "bg-red-50 text-red-700")}>
            {booking.status === "confirmed" ? "Confirmed" : "Cancelled"}
          </span>
          {canChange && booking.status === "confirmed" && !cancelling && (
            <Button variant="ghost" size="sm" onClick={() => setCancelling(true)} className="text-red-700">
              Cancel booking
            </Button>
          )}
        </div>
      </div>
      {cancelling && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for cancelling (required)"
            className="min-w-0 flex-1 rounded-xl border border-navy/15 px-3 py-1.5 font-body text-sm text-navy outline-none focus:border-orange"
          />
          <Button variant="ghost" size="sm" onClick={cancel} disabled={!reason.trim()} className="text-red-700 disabled:opacity-40">
            Confirm cancel
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setCancelling(false)}>
            Keep
          </Button>
        </div>
      )}
    </li>
  );
}

function BookingList({ bookings, session }: { bookings: InboxBooking[]; session: AdminSession }) {
  const [kind, setKind] = useState<"all" | BookingKind>("all");
  const visible = useMemo(() => bookings.filter((b) => kind === "all" || b.kind === kind).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [bookings, kind]);
  const confirmedTotal = bookings.filter((b) => b.status === "confirmed").reduce((sum, b) => sum + b.amount, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <FilterButton active={kind === "all"} onClick={() => setKind("all")}>All ({bookings.length})</FilterButton>
        {(Object.keys(BOOKING_KIND_LABEL) as BookingKind[]).map((k) => (
          <FilterButton key={k} active={kind === k} onClick={() => setKind(k)}>
            {BOOKING_KIND_LABEL[k]} ({bookings.filter((b) => b.kind === k).length})
          </FilterButton>
        ))}
        <span className="ml-auto font-body text-sm text-text-grey">Confirmed value: <span className="font-semibold text-navy">{formatInr(confirmedTotal)}</span> (demo)</span>
      </div>
      <ul className="flex flex-col gap-2">
        {visible.length === 0 && <li className="rounded-2xl border border-dashed border-navy/15 p-6 text-center font-body text-sm text-text-grey">No bookings yet.</li>}
        {visible.map((b) => (
          <BookingRow key={b.reference} booking={b} session={session} />
        ))}
      </ul>
    </div>
  );
}

export default function AdminBookingsPage() {
  const inbox = useDemoInbox();
  const [tab, setTab] = useState<"trips" | "bookings">("trips");
  const trips = inbox.requests.filter((r) => r.kind === "trip");
  const openTrips = trips.filter((r) => r.status === "pending").length;

  return (
    <AdminShell title="Trips & Bookings" permission="bookings.view">
      {(session) =>
        ADMIN_BACKEND_MODE ? (
          <div className="flex flex-col gap-6 pb-10">
            <BackendTripReview session={session} />
            <DemoOnlyNotice what="Booking management" />
          </div>
        ) : (
          <div className="flex flex-col gap-5 pb-10">
            <div className="flex gap-2 border-b border-navy/10">
              {(
                [
                  ["trips", `Trip verification${openTrips ? ` (${openTrips})` : ""}`],
                  ["bookings", `Bookings (${inbox.bookings.length})`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={cn("-mb-px border-b-2 px-3 py-2 font-body text-sm font-semibold", tab === id ? "border-orange text-navy" : "border-transparent text-text-grey hover:text-navy")}
                >
                  {label}
                </button>
              ))}
            </div>
            {tab === "trips" ? (
              <InboxRequestBoard requests={trips} emptyText="No trip is waiting for verification." renderActions={(r) => <TripDecision request={r} session={session} />} />
            ) : (
              <BookingList bookings={inbox.bookings} session={session} />
            )}
          </div>
        )
      }
    </AdminShell>
  );
}
