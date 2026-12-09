"use client";

import { useState } from "react";
import { CalendarDays, Lock, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CoordinatorAssignment } from "@/lib/coordinator-assignments-mock";
import { DestinationArt } from "@/components/coordinator/destination-art";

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
  /** Inline Accept/Decline, same handlers the detail dialog uses — the
   *  card is a second entry point to the identical accept/decline logic
   *  (eligibility re-check, duplicate-action guard), never a parallel one. */
  onAccept: (assignment: CoordinatorAssignment) => boolean;
  onDecline: (assignment: CoordinatorAssignment) => void;
}

/** Phase 4 (Field Ops redesign) — destination imagery, clearer trip
 *  facts, and direct Accept/Decline on the card itself (not only inside
 *  the detail dialog), each still gated behind the same confirmation step
 *  as before. */
export function AssignmentCard({ assignment, eligible, lockReason, onView, onAccept, onDecline }: AssignmentCardProps) {
  const [confirmingAccept, setConfirmingAccept] = useState(false);
  const [confirmingDecline, setConfirmingDecline] = useState(false);

  function handleConfirmAccept() {
    onAccept(assignment);
    setConfirmingAccept(false);
  }

  function handleConfirmDecline() {
    onDecline(assignment);
    setConfirmingDecline(false);
  }

  return (
    <div
      className="flex flex-col overflow-hidden rounded-2xl border border-navy/10 bg-white"
      style={{ boxShadow: "var(--tc-shadow-card)" }}
    >
      <div className="relative">
        <DestinationArt destination={assignment.destination} className="h-32 w-full" />
        <span className="absolute left-3 top-3">
          <TripTypeBadge tripType={assignment.tripType} />
        </span>
        <span className="absolute right-3 top-3">
          <DemoAssignmentTag />
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{assignment.destination}</p>
          <h3 className="mt-0.5 font-heading text-base font-semibold text-navy">{assignment.title}</h3>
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

        <div className="mt-auto flex flex-col gap-2 border-t border-navy/10 pt-3 sm:flex-row">
          <button
            type="button"
            onClick={() => onView(assignment)}
            className="rounded-full border border-navy/15 px-4 py-2 font-body text-sm font-medium text-navy transition-colors hover:bg-navy/5 sm:flex-1"
          >
            View Details
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDecline(true)}
            className="rounded-full border border-navy/15 px-4 py-2 font-body text-sm font-medium text-navy/70 transition-colors hover:bg-navy/5 sm:flex-1"
          >
            Decline
          </button>
          <Button type="button" variant="accent" size="sm" className="sm:flex-1" disabled={!eligible} onClick={() => setConfirmingAccept(true)}>
            Accept
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmingAccept}
        title={`Accept "${assignment.title}"?`}
        description="This confirms you're accepting this demo assignment. It will move from Available Assignments to My Trips."
        confirmLabel="Accept Assignment"
        onConfirm={handleConfirmAccept}
        onCancel={() => setConfirmingAccept(false)}
      />
      <ConfirmDialog
        open={confirmingDecline}
        title={`Decline "${assignment.title}"?`}
        description="This removes the assignment from your Available Assignments list for this demo session."
        confirmLabel="Decline Assignment"
        destructive
        onConfirm={handleConfirmDecline}
        onCancel={() => setConfirmingDecline(false)}
      />
    </div>
  );
}
