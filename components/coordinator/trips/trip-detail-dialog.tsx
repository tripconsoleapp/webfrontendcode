"use client";

import { useState } from "react";
import { AlertTriangle, Bus, CalendarDays, Hotel, Info, MapPin, Phone, ShieldAlert, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CoordinatorAssignment } from "@/lib/coordinator-assignments-mock";
import { CHECKLIST_TASKS, ChecklistTaskId, TripExecutionRecord, getChecklistProgress, isChecklistComplete } from "@/lib/coordinator-trip-execution-mock";
import { IncidentRecord, getIncidentsForAssignment } from "@/lib/coordinator-incidents-mock";
import { DemoAssignmentTag, TripTypeBadge } from "@/components/coordinator/assignments/assignment-card";
import { TripStatusBadge } from "@/components/coordinator/trips/trip-status-badge";
import { ChecklistItem } from "@/components/coordinator/trips/checklist-item";
import { ReportIncidentDialog } from "@/components/coordinator/incidents/report-incident-dialog";
import { IncidentListItem } from "@/components/coordinator/incidents/incident-list-item";
import { StatusUpdateBanner } from "@/components/operator/status-update-banner";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="flex items-center gap-1.5 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
        {icon}
        {label}
      </dt>
      <dd className="text-right font-body text-sm text-navy">{value}</dd>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <h3 className="flex items-center gap-2 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
        {icon}
        {title}
      </h3>
      <dl className="mt-2.5 flex flex-col gap-2.5">{children}</dl>
    </div>
  );
}

interface TripDetailDialogProps {
  trip: CoordinatorAssignment | null;
  execution: TripExecutionRecord;
  onClose: () => void;
  onStartTrip: (trip: CoordinatorAssignment) => void;
  onCompleteTask: (trip: CoordinatorAssignment, taskId: ChecklistTaskId) => void;
  onCompleteTrip: (trip: CoordinatorAssignment) => void;
}

/**
 * Task 3: all trip information here is read-only — there is no input,
 * edit button, or control anywhere in this dialog that could change the
 * assigned bus, hotel, itinerary, dates, or emergency contact. The ONLY
 * state this dialog can change is execution progress (start / checklist /
 * complete), each gated by its own confirmation where the brief asks for
 * one, and each ultimately enforced again by
 * lib/coordinator-trip-execution-mock.ts's own transition guards.
 */
export function TripDetailDialog({ trip, execution, onClose, onStartTrip, onCompleteTask, onCompleteTrip }: TripDetailDialogProps) {
  const [confirmingStart, setConfirmingStart] = useState(false);
  const [confirmingComplete, setConfirmingComplete] = useState(false);
  const [reportingIncident, setReportingIncident] = useState(false);
  const [incidentRefreshKey, setIncidentRefreshKey] = useState(0);
  const [incidentSuccessMessage, setIncidentSuccessMessage] = useState<string | null>(null);

  if (!trip) return null;

  const progress = getChecklistProgress(execution);
  const checklistDone = isChecklistComplete(execution);
  // Re-read fresh from storage on every render rather than caching in
  // state — `incidentRefreshKey` exists only to force this component to
  // re-render after a submission (setState always re-renders regardless
  // of whether the new value itself is read), so this list never goes
  // stale after Report Incident closes.
  const tripIncidents: IncidentRecord[] = getIncidentsForAssignment(trip.id);

  function handleConfirmStart() {
    onStartTrip(trip!);
    setConfirmingStart(false);
  }

  function handleIncidentSubmitted() {
    setReportingIncident(false);
    setIncidentRefreshKey((k) => k + 1);
    setIncidentSuccessMessage("Incident recorded in this demo system. A simulated Admin alert has been triggered — no real notification was sent.");
  }

  function handleConfirmComplete() {
    onCompleteTrip(trip!);
    setConfirmingComplete(false);
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={`${trip.title} details`} className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 px-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-semibold text-navy">{trip.title}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 font-body text-sm text-text-grey">
              <MapPin size={14} className="shrink-0 text-navy/40" />
              {trip.destination}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-grey hover:bg-navy/5 hover:text-navy">
            <X size={16} />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <TripTypeBadge tripType={trip.tripType} />
          <TripStatusBadge status={execution.status} />
          <DemoAssignmentTag />
        </div>

        {incidentSuccessMessage && (
          <div className="mt-3">
            <StatusUpdateBanner message={incidentSuccessMessage} onDismiss={() => setIncidentSuccessMessage(null)} />
          </div>
        )}

        <div className="mt-3 flex items-start gap-2 rounded-xl bg-navy/[0.03] px-3.5 py-2.5">
          <Info size={14} className="mt-0.5 shrink-0 text-navy/50" />
          <p className="font-body text-xs text-navy/60">
            All transport, accommodation, and contact details below are fictional demo data for this flow — not a real
            booking.
          </p>
        </div>

        <Section title="Trip Information" icon={<CalendarDays size={14} />}>
          <Row icon={<CalendarDays size={12} />} label="Departure" value={formatDate(trip.departureDate)} />
          <Row icon={<CalendarDays size={12} />} label="Return" value={formatDate(trip.returnDate)} />
          <Row icon={<CalendarDays size={12} />} label="Duration" value={trip.durationLabel} />
          <Row icon={<Users size={12} />} label="Group Size" value={`${trip.groupSize} travelers`} />
          <Row icon={<MapPin size={12} />} label="Meeting Point" value={trip.meetingPoint} />
        </Section>

        <Section title="Transport Information" icon={<Bus size={14} />}>
          <Row icon={<Bus size={12} />} label="Vehicle" value={trip.transport.vehicleType} />
          <Row icon={<Bus size={12} />} label="Registration" value={trip.transport.registrationNumber} />
          <Row icon={<Phone size={12} />} label="Driver" value={trip.transport.driverName} />
          <Row icon={<Phone size={12} />} label="Driver Contact" value={trip.transport.driverContact} />
        </Section>

        <Section title="Accommodation Information" icon={<Hotel size={14} />}>
          <Row icon={<Hotel size={12} />} label="Hotel" value={trip.accommodation.hotelName} />
          <Row icon={<MapPin size={12} />} label="Address" value={trip.accommodation.hotelAddress} />
          <Row icon={<CalendarDays size={12} />} label="Check-in" value={trip.accommodation.checkInTime} />
          <Row icon={<CalendarDays size={12} />} label="Check-out" value={trip.accommodation.checkOutTime} />
          <Row icon={<Phone size={12} />} label="Hotel Contact" value={trip.accommodation.contactNumber} />
        </Section>

        <Section title="Trip Coordination" icon={<ShieldAlert size={14} />}>
          <Row icon={<Phone size={12} />} label="Emergency Contact" value={trip.coordination.emergencyContactName} />
          <Row icon={<Phone size={12} />} label="Emergency Phone" value={trip.coordination.emergencyContactPhone} />
        </Section>

        <div className="mt-2.5">
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Important Instructions</p>
          <ul className="mt-1.5 flex flex-col gap-1.5">
            {trip.coordination.importantInstructions.map((line, i) => (
              <li key={i} className="font-body text-sm text-navy/80">
                &bull; {line}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-2.5">
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Itinerary</p>
          <ul className="mt-1.5 flex flex-col gap-1.5">
            {trip.itinerarySummary.map((line, i) => (
              <li key={i} className="font-body text-sm text-navy/80">
                {line}
              </li>
            ))}
          </ul>
        </div>

        {/* Execution controls — Task 4/5 */}
        <div className="mt-6 border-t border-navy/10 pt-5">
          <h3 className="font-heading text-base font-semibold text-navy">Trip Execution</h3>

          {execution.status === "upcoming" && (
            <div className="mt-3 flex flex-col gap-3">
              <p className="font-body text-sm text-text-grey">Start this trip once you and the group are underway.</p>
              <Button type="button" variant="accent" className="self-start" onClick={() => setConfirmingStart(true)}>
                Start Trip
              </Button>
            </div>
          )}

          {execution.status === "ongoing" && (
            <div className="mt-3 flex flex-col gap-3">
              <p className="font-body text-sm text-text-grey">
                {progress.completed} of {progress.total} tasks completed
              </p>
              <div className="h-2 w-full overflow-hidden rounded-full bg-navy/10">
                <div className="h-full rounded-full bg-orange transition-[width]" style={{ width: `${(progress.completed / progress.total) * 100}%` }} />
              </div>
              <div className="flex flex-col gap-2.5">
                {CHECKLIST_TASKS.map((task) => (
                  <ChecklistItem
                    key={task.id}
                    task={task}
                    completed={execution.checklist[task.id]}
                    onComplete={(taskId) => onCompleteTask(trip!, taskId)}
                  />
                ))}
              </div>
              {!checklistDone && (
                <p className="font-body text-xs text-text-grey">Complete all 3 tasks above before marking this trip Completed.</p>
              )}
              <Button type="button" variant="accent" className="self-start" disabled={!checklistDone} onClick={() => setConfirmingComplete(true)}>
                Mark Trip Completed
              </Button>
            </div>
          )}

          {execution.status === "completed" && (
            <div className="mt-3 rounded-xl border border-mint/50 bg-mint/15 px-4 py-3">
              <p className="font-body text-sm font-medium text-navy">
                This trip was completed{execution.completedAt ? ` on ${formatDate(execution.completedAt.slice(0, 10))}` : ""}. No
                further action is available.
              </p>
            </div>
          )}
        </div>

        {/* Incident reporting — Phase 14, Task 2/5. Submission is gated
           strictly on `execution.status === "ongoing"`; Upcoming and
           Completed each get a clear explanation instead of the action,
           and previously submitted reports for THIS trip stay visible
           regardless of status. */}
        <div className="mt-6 border-t border-navy/10 pt-5">
          <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-navy">
            <AlertTriangle size={16} className="text-navy/50" />
            Incident Reporting
          </h3>

          {execution.status === "ongoing" ? (
            <div className="mt-3">
              <p className="font-body text-sm text-text-grey">
                Flag a delay, accommodation issue, safety concern, or other problem with this trip.
              </p>
              <Button type="button" variant="outline" className="mt-3 self-start" onClick={() => setReportingIncident(true)}>
                Report Incident
              </Button>
            </div>
          ) : (
            <p className="mt-2 font-body text-sm text-text-grey">
              {execution.status === "upcoming"
                ? "Incident reporting becomes available once this trip is started and Ongoing."
                : "This trip is Completed. Incident reporting is only available while a trip is Ongoing."}
            </p>
          )}

          {tripIncidents.length > 0 && (
            <div className="mt-4 flex flex-col gap-2.5">
              <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
                Reported for this trip ({tripIncidents.length})
              </p>
              {tripIncidents.map((incident) => (
                <IncidentListItem key={incident.id} incident={incident} showTrip={false} />
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmingStart}
        title={`Start "${trip.title}"?`}
        description="This marks the trip as Ongoing and unlocks the execution checklist."
        confirmLabel="Start Trip"
        onConfirm={handleConfirmStart}
        onCancel={() => setConfirmingStart(false)}
      />
      <ConfirmDialog
        open={confirmingComplete}
        title={`Mark "${trip.title}" as Completed?`}
        description="This moves the trip from Ongoing to Completed. This cannot be undone."
        confirmLabel="Mark Completed"
        onConfirm={handleConfirmComplete}
        onCancel={() => setConfirmingComplete(false)}
      />

      {reportingIncident && (
        <ReportIncidentDialog
          assignmentId={trip.id}
          tripTitle={trip.title}
          onClose={() => setReportingIncident(false)}
          onSubmitted={handleIncidentSubmitted}
        />
      )}
    </div>
  );
}
