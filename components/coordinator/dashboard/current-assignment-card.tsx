import Link from "next/link";
import { AlertTriangle, CalendarDays, Compass, MapPin, Users } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CoordinatorAssignment } from "@/lib/coordinator-assignments-mock";
import { TripExecutionStatus } from "@/lib/coordinator-trip-execution-mock";
import { DestinationArt } from "@/components/coordinator/destination-art";
import { TripTypeBadge } from "@/components/coordinator/assignments/assignment-card";
import { TripStatusBadge } from "@/components/coordinator/trips/trip-status-badge";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

interface CurrentAssignmentCardProps {
  trip: CoordinatorAssignment | null;
  status: Extract<TripExecutionStatus, "ongoing" | "upcoming"> | null;
}

/**
 * Phase 4 (Field Ops redesign) — the dashboard's single most prominent
 * element: the coordinator's current (ongoing) trip, or failing that their
 * next (soonest upcoming) one. `trip`/`status` are computed by the caller
 * from the exact same `getAcceptedAssignments()` + trip-execution records
 * every other Coordinator page already reads — nothing here invents data,
 * and a completed-only trip list correctly falls through to the empty
 * state below, since "completed" is neither current nor next.
 */
export function CurrentAssignmentCard({ trip, status }: CurrentAssignmentCardProps) {
  if (!trip || !status) {
    return (
      <div
        className="flex flex-col items-center gap-3 rounded-2xl border border-orange/20 bg-orange/[0.03] px-6 py-14 text-center"
        style={{ boxShadow: "var(--tc-shadow-card)" }}
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-orange/15 text-orange">
          <Compass size={26} />
        </span>
        <h3 className="font-heading text-xl font-semibold text-navy">No active or upcoming assignment</h3>
        <p className="max-w-sm font-body text-sm text-text-grey">
          Accept an assignment to see it featured here — with trip dates, status, and quick actions, front and center.
        </p>
        <Link href="/coordinator/assignments" className={buttonVariants({ variant: "accent", className: "mt-1" })}>
          Explore Available Assignments
        </Link>
      </div>
    );
  }

  const eyebrow = status === "ongoing" ? "Current Trip" : "Next Trip";

  return (
    <div className="overflow-hidden rounded-2xl border border-navy/10 bg-white" style={{ boxShadow: "var(--tc-shadow-raised)" }}>
      <DestinationArt destination={trip.destination} className="h-36 w-full sm:h-44" />

      <div className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-body text-xs font-semibold uppercase tracking-wide text-orange">{eyebrow}</p>
            <h2 className="mt-1 font-heading text-2xl font-bold text-navy">{trip.title}</h2>
            <p className="mt-1 flex items-center gap-1.5 font-body text-sm text-text-grey">
              <MapPin size={14} className="shrink-0 text-navy/40" />
              {trip.destination}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <TripStatusBadge status={status} />
            <TripTypeBadge tripType={trip.tripType} />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 font-body text-sm text-navy/80">
          <span className="flex items-center gap-1.5">
            <CalendarDays size={15} className="shrink-0 text-navy/40" />
            {formatDate(trip.departureDate)} – {formatDate(trip.returnDate)}
          </span>
          <span>{trip.durationLabel}</span>
          <span className="flex items-center gap-1.5">
            <Users size={15} className="shrink-0 text-navy/40" />
            {trip.groupSize} travelers
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Link href="/coordinator/trips" className={buttonVariants({ variant: "accent", className: "flex-1 justify-center" })}>
            View Trip Details
          </Link>
          <Link
            href="/coordinator/incidents"
            className="flex flex-1 items-center justify-center gap-2 rounded-full border border-navy/15 px-6 py-3 font-body text-sm font-medium text-navy transition-colors hover:bg-navy/5"
          >
            <AlertTriangle size={15} /> Report an Incident
          </Link>
        </div>
      </div>
    </div>
  );
}
