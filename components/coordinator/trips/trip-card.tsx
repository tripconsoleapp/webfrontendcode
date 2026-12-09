import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/cn";
import { CoordinatorAssignment } from "@/lib/coordinator-assignments-mock";
import { TripExecutionStatus } from "@/lib/coordinator-trip-execution-mock";
import { DemoAssignmentTag, TripTypeBadge } from "@/components/coordinator/assignments/assignment-card";
import { TripStatusBadge } from "@/components/coordinator/trips/trip-status-badge";
import { DestinationArt } from "@/components/coordinator/destination-art";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/** Matches trip-status-badge.tsx's Phase 4 color mapping — a top accent
 *  bar on the card's image, so status reads at a glance before the badge
 *  text is parsed. */
const STATUS_ACCENT: Record<TripExecutionStatus, string> = {
  upcoming: "bg-navy",
  ongoing: "bg-orange",
  completed: "bg-mint",
};

interface TripCardProps {
  trip: CoordinatorAssignment;
  status: TripExecutionStatus;
  onView: (trip: CoordinatorAssignment) => void;
}

/** Phase 4 (Field Ops redesign) — a card for the responsive trip grid,
 *  replacing the previous full-width row layout. All trip information
 *  (dates, duration, status) stays directly visible on the card face —
 *  nothing is hidden behind a swipe. */
export function TripCard({ trip, status, onView }: TripCardProps) {
  return (
    <button
      type="button"
      onClick={() => onView(trip)}
      className="flex flex-col overflow-hidden rounded-2xl border border-navy/10 bg-white text-left transition-shadow hover:shadow-[var(--tc-shadow-card-hover)]"
      style={{ boxShadow: "var(--tc-shadow-card)" }}
    >
      <div className="relative">
        <DestinationArt destination={trip.destination} className="h-32 w-full" />
        <span className={cn("absolute left-0 top-0 h-1.5 w-full", STATUS_ACCENT[status])} />
        <span className="absolute right-3 top-3">
          <TripStatusBadge status={status} />
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{trip.destination}</p>
          <h3 className="mt-0.5 font-heading text-base font-semibold text-navy">{trip.title}</h3>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-sm text-text-grey">
          <span className="flex items-center gap-1.5">
            <CalendarDays size={14} className="shrink-0 text-navy/40" />
            {formatDate(trip.departureDate)} – {formatDate(trip.returnDate)}
          </span>
          <span>{trip.durationLabel}</span>
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-navy/10 pt-3">
          <TripTypeBadge tripType={trip.tripType} />
          <DemoAssignmentTag />
        </div>
      </div>
    </button>
  );
}
