import { CalendarDays, MapPin } from "lucide-react";
import { CoordinatorAssignment } from "@/lib/coordinator-assignments-mock";
import { TripExecutionStatus } from "@/lib/coordinator-trip-execution-mock";
import { DemoAssignmentTag, TripTypeBadge } from "@/components/coordinator/assignments/assignment-card";
import { TripStatusBadge } from "@/components/coordinator/trips/trip-status-badge";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

interface TripCardProps {
  trip: CoordinatorAssignment;
  status: TripExecutionStatus;
  onView: (trip: CoordinatorAssignment) => void;
}

export function TripCard({ trip, status, onView }: TripCardProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-navy/10 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-heading text-base font-semibold text-navy">{trip.title}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 font-body text-sm text-text-grey">
            <MapPin size={14} className="shrink-0 text-navy/40" />
            {trip.destination}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <TripTypeBadge tripType={trip.tripType} />
          <DemoAssignmentTag />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-body text-sm text-text-grey">
        <span className="flex items-center gap-1.5">
          <CalendarDays size={14} className="shrink-0 text-navy/40" />
          {formatDate(trip.departureDate)} – {formatDate(trip.returnDate)}
        </span>
        <span>{trip.durationLabel}</span>
      </div>

      <TripStatusBadge status={status} />

      <button
        type="button"
        onClick={() => onView(trip)}
        className="self-start rounded-full border border-navy/15 px-4 py-2 font-body text-sm font-medium text-navy transition-colors hover:bg-navy/5"
      >
        View Details
      </button>
    </div>
  );
}
