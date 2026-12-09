"use client";

import { useState } from "react";
import { AlertTriangle, Bus, CalendarDays, Hotel, Info, ListChecks, MapPin, Phone, ShieldAlert, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CollapsibleSection } from "@/components/coordinator/collapsible-section";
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

interface TripDetailDialogProps {
  trip: CoordinatorAssignment | null;
  execution: TripExecutionRecord;
  onClose: () => void;
  onStartTrip: (trip: CoordinatorAssignment) => void;
  onCompleteTask: (trip: CoordinatorAssignment, taskId: ChecklistTaskId) => void;
  onCompleteTrip: (trip: CoordinatorAssignment) => void;
}

/**
 * Phase 5 (Field Ops redesign) — restructured hierarchy: header and status
 * first, then the execution area (the checklist for an Ongoing trip, a
 * Start-Trip prompt for Upcoming, a completion summary for Completed),
 * THEN the read-only reference information — transport, accommodation,
 * emergency contacts, instructions, and itinerary — each tucked into its
 * own collapsible section so a Coordinator reaches the checklist in one
 * glance instead of scrolling past all of it first.
 *
 * Task 3 (unchanged from before this phase): all trip information here is
 * read-only — there is no input, edit button, or control anywhere in this
 * dialog that could change the assigned bus, hotel, itinerary, dates, or
 * emergency contact. The ONLY state this dialog can change is execution
 * progress (start / checklist / complete), each still gated by its own
 * confirmation and still ultimately enforced by
 * lib/coordinator-trip-execution-mock.ts's own transition guards — no
 * completion rule or persistence call changed in this pass, only the
 * layout around them.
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
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${trip.title} details`}
      className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 sm:items-center sm:px-4"
    >
      <div className="flex h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:h-auto sm:max-h-[90vh] sm:max-w-lg sm:rounded-2xl">
        {/* Fixed header — never scrolls away, so title/status/close stay reachable */}
        <div className="shrink-0 border-b border-navy/10 p-6 pb-4">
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

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <TripTypeBadge tripType={trip.tripType} />
            <TripStatusBadge status={execution.status} />
            <DemoAssignmentTag />
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6 pt-4">
          {incidentSuccessMessage && (
            <div className="mb-4">
              <StatusUpdateBanner message={incidentSuccessMessage} onDismiss={() => setIncidentSuccessMessage(null)} />
            </div>
          )}

          {/* Execution area — the checklist for Ongoing, front and center,
             immediately below the header; a Start-Trip prompt for
             Upcoming; a completion summary for Completed. */}
          {execution.status === "ongoing" && (
            <div className="rounded-2xl border border-orange/20 bg-orange/[0.03] p-5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-navy">
                  <ListChecks size={17} className="text-orange" />
                  Execution Checklist
                </h3>
                <span className="font-body text-sm font-semibold text-navy">
                  {progress.completed} / {progress.total}
                </span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-navy/10">
                <div
                  className="h-full rounded-full bg-mint transition-[width]"
                  style={{ width: `${(progress.completed / progress.total) * 100}%` }}
                />
              </div>
              <div className="mt-4 flex flex-col gap-2.5">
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
                <p className="mt-3 font-body text-xs text-navy/60">Complete all 3 tasks above before marking this trip Completed.</p>
              )}
              <Button type="button" variant="accent" className="mt-4 w-full sm:w-auto" disabled={!checklistDone} onClick={() => setConfirmingComplete(true)}>
                Mark Trip Completed
              </Button>
            </div>
          )}

          {execution.status === "upcoming" && (
            <div className="rounded-2xl border border-navy/10 bg-navy/[0.03] p-5">
              <h3 className="font-heading text-base font-semibold text-navy">Ready to start?</h3>
              <p className="mt-1.5 font-body text-sm text-text-grey">Start this trip once you and the group are underway. This unlocks the execution checklist.</p>
              <Button type="button" variant="accent" className="mt-3 w-full sm:w-auto" onClick={() => setConfirmingStart(true)}>
                Start Trip
              </Button>
            </div>
          )}

          {execution.status === "completed" && (
            <div className="rounded-2xl border border-mint/50 bg-mint/15 p-5">
              <p className="font-body text-sm font-medium text-navy">
                This trip was completed{execution.completedAt ? ` on ${formatDate(execution.completedAt.slice(0, 10))}` : ""}. No
                further action is available.
              </p>
            </div>
          )}

          <div className="mt-3 flex items-start gap-2 rounded-xl bg-navy/[0.03] px-3.5 py-2.5">
            <Info size={14} className="mt-0.5 shrink-0 text-navy/50" />
            <p className="font-body text-xs text-navy/60">
              All transport, accommodation, and contact details below are fictional demo data for this flow — not a real
              booking.
            </p>
          </div>

          <dl className="mt-4 flex flex-col gap-2.5 rounded-xl border border-navy/10 p-4">
            <Row icon={<CalendarDays size={12} />} label="Departure" value={formatDate(trip.departureDate)} />
            <Row icon={<CalendarDays size={12} />} label="Return" value={formatDate(trip.returnDate)} />
            <Row icon={<CalendarDays size={12} />} label="Duration" value={trip.durationLabel} />
            <Row icon={<Users size={12} />} label="Group Size" value={`${trip.groupSize} travelers`} />
            <Row icon={<MapPin size={12} />} label="Meeting Point" value={trip.meetingPoint} />
          </dl>

          {/* Reference information — Phase 5: moved into collapsible
             sections below the checklist, instead of a long forced scroll
             before it. */}
          <div className="mt-4 flex flex-col gap-2.5">
            <CollapsibleSection title="Transport Details" icon={<Bus size={15} className="text-navy/50" />}>
              <dl className="flex flex-col gap-2.5">
                <Row icon={<Bus size={12} />} label="Vehicle" value={trip.transport.vehicleType} />
                <Row icon={<Bus size={12} />} label="Registration" value={trip.transport.registrationNumber} />
                <Row icon={<Phone size={12} />} label="Driver" value={trip.transport.driverName} />
                <Row icon={<Phone size={12} />} label="Driver Contact" value={trip.transport.driverContact} />
              </dl>
            </CollapsibleSection>

            <CollapsibleSection title="Hotel / Accommodation" icon={<Hotel size={15} className="text-navy/50" />}>
              <dl className="flex flex-col gap-2.5">
                <Row icon={<Hotel size={12} />} label="Hotel" value={trip.accommodation.hotelName} />
                <Row icon={<MapPin size={12} />} label="Address" value={trip.accommodation.hotelAddress} />
                <Row icon={<CalendarDays size={12} />} label="Check-in" value={trip.accommodation.checkInTime} />
                <Row icon={<CalendarDays size={12} />} label="Check-out" value={trip.accommodation.checkOutTime} />
                <Row icon={<Phone size={12} />} label="Hotel Contact" value={trip.accommodation.contactNumber} />
              </dl>
            </CollapsibleSection>

            <CollapsibleSection title="Emergency Contacts" icon={<ShieldAlert size={15} className="text-navy/50" />}>
              <dl className="flex flex-col gap-2.5">
                <Row icon={<Phone size={12} />} label="Emergency Contact" value={trip.coordination.emergencyContactName} />
                <Row icon={<Phone size={12} />} label="Emergency Phone" value={trip.coordination.emergencyContactPhone} />
              </dl>
            </CollapsibleSection>

            <CollapsibleSection title="Important Instructions" icon={<Info size={15} className="text-navy/50" />}>
              <ul className="flex flex-col gap-1.5">
                {trip.coordination.importantInstructions.map((line, i) => (
                  <li key={i} className="font-body text-sm text-navy/80">
                    &bull; {line}
                  </li>
                ))}
              </ul>
            </CollapsibleSection>

            <CollapsibleSection title="Itinerary" icon={<CalendarDays size={15} className="text-navy/50" />}>
              <ul className="flex flex-col gap-1.5">
                {trip.itinerarySummary.map((line, i) => (
                  <li key={i} className="font-body text-sm text-navy/80">
                    {line}
                  </li>
                ))}
              </ul>
            </CollapsibleSection>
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
