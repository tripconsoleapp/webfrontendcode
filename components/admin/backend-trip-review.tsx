"use client";

/**
 * Admin Trips & Bookings, backend mode: trips organizers submitted from the
 * website (status UNDER_REVIEW), listed by GET /admin/trips. The admin
 * approves (→ VERIFIED), sends back for changes (→ DRAFT) or rejects
 * (→ CANCELLED) with POST /trips/:id/review; the organizer sees the new
 * status on their dashboard.
 */
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Loader2, RotateCcw, XCircle } from "lucide-react";
import { BackendTripDetails } from "@/components/admin/backend-trip-details";
import { FilterButton, ReasonField, formatAdminDate } from "@/components/admin/inbox-requests";
import { Button } from "@/components/ui/button";
import { adminFetch } from "@/lib/admin/backend-client";
import { hasPermission } from "@/lib/admin/roles";
import type { AdminSession } from "@/lib/admin/session";
import { ApiError } from "@/lib/api-client";

type TripStatus = "UNDER_REVIEW" | "VERIFIED" | "DRAFT" | "CANCELLED";

interface AdminTrip {
  id: string;
  title: string;
  tripType: string;
  status: string;
  version: number;
  startDate: string;
  endDate: string;
  participantCount: number;
  staffCount: number;
  costSnapshot: { totalAmount?: number; perParticipantCost?: number; advanceAmount?: number } | null;
  adminNote: string | null;
  reviewedAt: string | null;
  updatedAt: string;
  organizer: {
    email: string | null;
    phone: string | null;
    organizerProfile: { displayName: string | null; contactPerson: string | null; city: string | null } | null;
  };
  destinations: { locationName: string; stayDurationHours: number | null }[];
  services: { serviceType: string; quantity: number | null }[];
}

type Page = { data: AdminTrip[]; meta: { total: number } };

const FILTERS: { status: TripStatus; label: string }[] = [
  { status: "UNDER_REVIEW", label: "Waiting for review" },
  { status: "VERIFIED", label: "Approved" },
  { status: "DRAFT", label: "Sent back / not submitted" },
  { status: "CANCELLED", label: "Rejected or cancelled" },
];

const STATUS_LABEL: Record<string, string> = {
  UNDER_REVIEW: "Waiting for review",
  VERIFIED: "Approved",
  DRAFT: "Draft",
  CANCELLED: "Cancelled",
};

const SERVICE_LABEL: Record<string, string> = {
  VEHICLE: "Transport",
  HOTEL: "Stay",
  RESTAURANT: "Meals",
  ACTIVITY: "Activities",
  DESTINATION: "Itinerary",
};

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function TripDecision({ trip, session, onDone }: { trip: AdminTrip; session: AdminSession; onDone: () => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (trip.status !== "UNDER_REVIEW") return null;
  if (!hasPermission(session.roles, "bookings.change_status")) {
    return <p className="mt-4 rounded-xl bg-navy/[0.03] p-3 font-body text-sm text-navy">Your role can view trips but not decide them.</p>;
  }

  const decide = async (action: "APPROVE" | "REQUEST_REVISION" | "REJECT") => {
    const adminNote = note.trim() || (action === "APPROVE" ? "Trip details and pricing checked." : "");
    if (!adminNote) return;
    setBusy(true);
    setError(null);
    try {
      await adminFetch(`/trips/${trip.id}/review`, { method: "POST", body: { action, adminNote } });
      onDone();
    } catch (e) {
      setError(e instanceof ApiError || e instanceof Error ? e.message : "Couldn't save the decision.");
      setBusy(false);
    }
  };

  return (
    <div className="mt-5 border-t border-navy/10 pt-4">
      <ReasonField
        id={`trip-note-${trip.id}`}
        label="Note (sent to the organizer)"
        value={note}
        onChange={setNote}
        placeholder="Required to send back or reject, e.g. Please add the vehicle details. / Dates clash with exam week."
      />
      {error && <p className="mt-2 font-body text-sm text-red-700">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="accent" size="sm" disabled={busy} onClick={() => decide("APPROVE")} className="gap-1.5">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />} Approve trip
        </Button>
        <Button variant="ghost" size="sm" disabled={busy || !note.trim()} onClick={() => decide("REQUEST_REVISION")} className="gap-1.5 disabled:opacity-40">
          <RotateCcw size={15} /> Send back for changes
        </Button>
        <Button variant="ghost" size="sm" disabled={busy || !note.trim()} onClick={() => decide("REJECT")} className="gap-1.5 text-red-700 disabled:opacity-40">
          <XCircle size={15} /> Reject
        </Button>
      </div>
    </div>
  );
}

function TripCard({ trip, session, onDone }: { trip: AdminTrip; session: AdminSession; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const organizer = trip.organizer.organizerProfile?.displayName ?? trip.organizer.email ?? "Organizer";
  const route = trip.destinations.map((d) => d.locationName).join(" → ") || "—";
  const services = Array.from(new Set(trip.services.map((s) => SERVICE_LABEL[s.serviceType] ?? s.serviceType)));
  const cost = trip.costSnapshot?.totalAmount;
  const rows: [string, string][] = [
    ["Organizer", [organizer, trip.organizer.email, trip.organizer.phone].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(" · ")],
    ["Dates", `${day(trip.startDate)} – ${day(trip.endDate)}`],
    ["Travellers", `${trip.participantCount}${trip.staffCount ? ` + ${trip.staffCount} staff` : ""}`],
    ["Route", route],
    ["Services", services.join(", ") || "—"],
    ["Total with facilitation charge", cost != null ? `${inr(cost)} (version ${trip.version})` : "—"],
  ];
  return (
    <li className="rounded-2xl border border-navy/10 bg-white p-5" data-trip-id={trip.id}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-heading text-base font-semibold text-navy">{trip.title}</p>
          <p className="font-body text-xs text-text-grey">
            {trip.tripType} · updated {formatAdminDate(trip.updatedAt)}
          </p>
        </div>
        <span className="rounded-full bg-navy/5 px-3 py-1 font-body text-xs font-semibold text-navy">{STATUS_LABEL[trip.status] ?? trip.status}</span>
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="font-body text-xs uppercase tracking-wide text-text-grey">{k}</dt>
            <dd className="font-body text-sm text-navy">{v}</dd>
          </div>
        ))}
      </dl>
      {trip.adminNote && trip.status !== "UNDER_REVIEW" && (
        <p className="mt-4 rounded-xl bg-navy/[0.03] p-3 font-body text-sm text-navy">
          Admin note{trip.reviewedAt ? ` (${formatAdminDate(trip.reviewedAt)})` : ""}: {trip.adminNote}
        </p>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="mt-4 inline-flex items-center gap-1.5 font-body text-sm font-semibold text-orange underline-offset-2 hover:underline"
      >
        {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />} {open ? "Hide trip details" : "View full trip details"}
      </button>
      {open && (
        <div className="mt-3">
          <BackendTripDetails tripId={trip.id} />
        </div>
      )}
      <TripDecision trip={trip} session={session} onDone={onDone} />
    </li>
  );
}

export function BackendTripReview({ session }: { session: AdminSession }) {
  const [status, setStatus] = useState<TripStatus>("UNDER_REVIEW");
  const [result, setResult] = useState<{ key: string; page?: Page; error?: string } | null>(null);
  const [waiting, setWaiting] = useState<number | null>(null);
  const [reload, setReload] = useState(0);
  const key = `${status}|${reload}`;

  useEffect(() => {
    let cancelled = false;
    adminFetch<Page>(`/admin/trips?status=${status}&limit=50`)
      .then((page) => !cancelled && setResult({ key, page }))
      .catch((e: unknown) => !cancelled && setResult({ key, error: e instanceof Error ? e.message : "Couldn't load trips." }));
    adminFetch<Page>(`/admin/trips?status=UNDER_REVIEW&limit=1`)
      .then((page) => !cancelled && setWaiting(page.meta.total))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [status, key]);

  const refresh = useCallback(() => setReload((n) => n + 1), []);
  const loading = !result || result.key !== key;

  return (
    <div className="flex flex-col gap-4" data-testid="backend-trip-review">
      <p className="font-body text-sm text-text-grey">
        Trips organizers submitted from the website. Approve, send back or reject each one; the organizer sees the new status on their dashboard.
      </p>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <FilterButton key={f.status} active={status === f.status} onClick={() => setStatus(f.status)}>
            {f.label}
            {f.status === "UNDER_REVIEW" && waiting ? ` (${waiting})` : ""}
          </FilterButton>
        ))}
      </div>
      {loading ? (
        <p className="flex items-center gap-2 py-10 font-body text-sm text-text-grey">
          <Loader2 size={16} className="animate-spin" /> Loading trips from the backend…
        </p>
      ) : result.error ? (
        <p className="rounded-2xl bg-red-50 p-4 font-body text-sm text-red-700">{result.error}</p>
      ) : !result.page?.data.length ? (
        <p className="rounded-2xl border border-dashed border-navy/15 p-6 text-center font-body text-sm text-text-grey">
          {status === "UNDER_REVIEW" ? "No trip is waiting for review." : "No trips here."}
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {result.page.data.map((t) => (
            <TripCard key={t.id} trip={t} session={session} onDone={refresh} />
          ))}
        </ul>
      )}
    </div>
  );
}
