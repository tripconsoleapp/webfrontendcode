"use client";

import { useState } from "react";
import { AlertTriangle, CalendarDays, Lock, MapPin, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CoordinatorAssignment } from "@/lib/coordinator-assignments-mock";
import { DemoAssignmentTag, TripTypeBadge } from "@/components/coordinator/assignments/assignment-card";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

interface AssignmentDetailDialogProps {
  assignment: CoordinatorAssignment | null;
  eligible: boolean;
  lockReason: string | null;
  /** Set by the caller when a fresh eligibility recheck at the moment of
   *  Accept blocked the action — surfaced here rather than failing
   *  silently when it differs from what was shown when the dialog opened. */
  acceptError: string | null;
  onClose: () => void;
  onAccept: (assignment: CoordinatorAssignment) => boolean;
  onDecline: (assignment: CoordinatorAssignment) => void;
}

/**
 * Task 5/6: shows the full assignment detail plus Accept/Decline. Accept
 * is gated behind a confirmation dialog that names the trip, and
 * `onAccept` itself re-checks eligibility at the moment of confirmation
 * (see components/coordinator/assignments-content.tsx's handler) — this
 * dialog never assumes the `eligible` prop it was opened with is still
 * true by the time the Coordinator actually confirms.
 */
export function AssignmentDetailDialog({ assignment, eligible, lockReason, acceptError, onClose, onAccept, onDecline }: AssignmentDetailDialogProps) {
  const [confirmingAccept, setConfirmingAccept] = useState(false);
  const [confirmingDecline, setConfirmingDecline] = useState(false);

  if (!assignment) return null;

  function handleConfirmAccept() {
    const succeeded = onAccept(assignment!);
    setConfirmingAccept(false);
    if (succeeded) onClose();
  }

  function handleConfirmDecline() {
    onDecline(assignment!);
    setConfirmingDecline(false);
    onClose();
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={`${assignment.title} details`} className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 px-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-semibold text-navy">{assignment.title}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 font-body text-sm text-text-grey">
              <MapPin size={14} className="shrink-0 text-navy/40" />
              {assignment.destination}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-grey hover:bg-navy/5 hover:text-navy">
            <X size={16} />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <TripTypeBadge tripType={assignment.tripType} />
          <DemoAssignmentTag />
        </div>

        <dl className="mt-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Departure</dt>
            <dd className="font-body text-sm text-navy">{formatDate(assignment.departureDate)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Return</dt>
            <dd className="font-body text-sm text-navy">{formatDate(assignment.returnDate)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Duration</dt>
            <dd className="font-body text-sm text-navy">{assignment.durationLabel}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Group Size</dt>
            <dd className="flex items-center gap-1.5 font-body text-sm text-navy">
              <Users size={14} className="shrink-0 text-navy/40" />
              {assignment.groupSize} travelers
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Meeting Point</dt>
            <dd className="text-right font-body text-sm text-navy">{assignment.meetingPoint}</dd>
          </div>
        </dl>

        <div className="mt-4">
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Description</p>
          <p className="mt-1.5 font-body text-sm text-navy/80">{assignment.description}</p>
        </div>

        <div className="mt-4">
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Itinerary Summary</p>
          <ul className="mt-1.5 flex flex-col gap-1.5">
            {assignment.itinerarySummary.map((line, i) => (
              <li key={i} className="flex items-start gap-2 font-body text-sm text-navy/80">
                <CalendarDays size={14} className="mt-0.5 shrink-0 text-navy/30" />
                {line}
              </li>
            ))}
          </ul>
        </div>

        <div className={`mt-5 flex items-start gap-2.5 rounded-xl px-4 py-3 ${eligible ? "border border-mint/50 bg-mint/15" : "border border-navy/10 bg-navy/[0.03]"}`}>
          {!eligible && <Lock size={16} className="mt-0.5 shrink-0 text-navy/50" />}
          <p className="font-body text-sm text-navy/80">
            {eligible ? "You meet the verification requirements to accept this assignment." : lockReason}
          </p>
        </div>

        {acceptError && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive-soft px-4 py-3">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-destructive" />
            <p className="font-body text-sm text-destructive">{acceptError}</p>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => setConfirmingDecline(true)}
            className="flex-1 rounded-full border border-navy/15 py-2.5 font-body text-sm font-medium text-navy hover:bg-navy/5"
          >
            Decline Assignment
          </button>
          <Button type="button" variant="accent" className="flex-1" disabled={!eligible} onClick={() => setConfirmingAccept(true)}>
            Accept Assignment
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
