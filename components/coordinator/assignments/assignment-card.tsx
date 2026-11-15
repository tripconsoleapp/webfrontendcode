import { CalendarDays, Lock, MapPin, Users } from "lucide-react";
import { CoordinatorAssignment } from "@/lib/coordinator-assignments-mock";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/** The one badge every assignment card and the detail dialog both carry —
 *  Task 3: "Make it obvious in the UI that these are demonstration
 *  assignments, not actual bookings." */
export function DemoAssignmentTag() {
  return (
    <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-navy/15 px-2 py-0.5 font-body text-[10px] font-semibold uppercase tracking-wide text-text-grey">
      Demo Assignment
    </span>
  );
}

const TRIP_TYPE_LABEL: Record<CoordinatorAssignment["tripType"], string> = {
  ordinary: "Ordinary Trip",
  school: "School Trip",
};

const TRIP_TYPE_BADGE_CLASS: Record<CoordinatorAssignment["tripType"], string> = {
  ordinary: "bg-navy/10 text-navy",
  school: "bg-orange/15 text-orange",
};

export function TripTypeBadge({ tripType }: { tripType: CoordinatorAssignment["tripType"] }) {
  return (
    <span className={`inline-flex w-fit shrink-0 rounded-full px-2.5 py-1 font-body text-xs font-semibold ${TRIP_TYPE_BADGE_CLASS[tripType]}`}>
      {TRIP_TYPE_LABEL[tripType]}
    </span>
  );
}

interface AssignmentCardProps {
  assignment: CoordinatorAssignment;
  eligible: boolean;
  lockReason: string | null;
  onView: (assignment: CoordinatorAssignment) => void;
}

export function AssignmentCard({ assignment, eligible, lockReason, onView }: AssignmentCardProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-navy/10 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-heading text-base font-semibold text-navy">{assignment.title}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 font-body text-sm text-text-grey">
            <MapPin size={14} className="shrink-0 text-navy/40" />
            {assignment.destination}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <TripTypeBadge tripType={assignment.tripType} />
          <DemoAssignmentTag />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-body text-sm text-text-grey">
        <span className="flex items-center gap-1.5">
          <CalendarDays size={14} className="shrink-0 text-navy/40" />
          {formatDate(assignment.departureDate)} – {formatDate(assignment.returnDate)}
        </span>
        <span>{assignment.durationLabel}</span>
        <span className="flex items-center gap-1.5">
          <Users size={14} className="shrink-0 text-navy/40" />
          {assignment.groupSize} travelers
        </span>
      </div>

      <div className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 ${eligible ? "bg-mint/20" : "bg-navy/[0.03]"}`}>
        {!eligible && <Lock size={14} className="mt-0.5 shrink-0 text-navy/40" />}
        <p className={`font-body text-xs ${eligible ? "font-semibold text-navy" : "text-navy/60"}`}>
          {eligible ? "Eligible — you can accept this assignment." : lockReason}
        </p>
      </div>

      <button
        type="button"
        onClick={() => onView(assignment)}
        className="self-start rounded-full border border-navy/15 px-4 py-2 font-body text-sm font-medium text-navy transition-colors hover:bg-navy/5"
      >
        View Details
      </button>
    </div>
  );
}
