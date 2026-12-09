"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock3, Map, PlayCircle, UserCog } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CoordinatorShell } from "@/components/layout/coordinator/coordinator-shell";
import { useCoordinatorOnboardingState } from "@/lib/use-coordinator-onboarding-state";
import { CoordinatorAssignment, getAcceptedAssignments } from "@/lib/coordinator-assignments-mock";
import {
  TripExecutionRecord,
  ChecklistTaskId,
  getTripExecution,
  startTrip,
  completeChecklistTask,
  completeTrip,
} from "@/lib/coordinator-trip-execution-mock";
import { TripCard } from "@/components/coordinator/trips/trip-card";
import { TripDetailDialog } from "@/components/coordinator/trips/trip-detail-dialog";
import { StatusUpdateBanner } from "@/components/operator/status-update-banner";

/**
 * /coordinator/trips — Phase 13. Reads accepted assignments exactly as
 * Phase 12 built them (lib/coordinator-assignments-mock.ts#getAcceptedAssignments
 * — declined assignments never reach this list by construction, since
 * that function only ever returns assignments with an "accepted" action
 * record) and layers each one's execution status/checklist on top from
 * the separate Phase 13 store.
 */
export function TripsContent() {
  const { state, loaded } = useCoordinatorOnboardingState();
  const [trips, setTrips] = useState<CoordinatorAssignment[] | null>(null);
  const [executions, setExecutions] = useState<Record<string, TripExecutionRecord>>({});
  const [viewingTrip, setViewingTrip] = useState<CoordinatorAssignment | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function reloadExecutions(list: CoordinatorAssignment[]) {
    const map: Record<string, TripExecutionRecord> = {};
    for (const trip of list) map[trip.id] = getTripExecution(trip.id);
    setExecutions(map);
  }

  useEffect(() => {
    if (loaded && state && state.step === "complete") {
      const accepted = getAcceptedAssignments();
      setTrips(accepted);
      reloadExecutions(accepted);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, state]);

  if (!loaded) {
    return <div className="mx-auto mt-24 h-64 w-full max-w-5xl animate-pulse rounded-2xl bg-navy/[0.04]" />;
  }

  if (!state || state.step !== "complete") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
          <UserCog size={26} />
        </span>
        <h1 className="font-heading text-2xl font-semibold text-navy">No Field Coordinator account found</h1>
        <p className="max-w-sm font-body text-base text-text-grey">
          Complete Field Coordinator onboarding first to see your trips.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Field Coordinator Onboarding
        </Link>
      </div>
    );
  }

  if (trips === null) {
    return (
      <CoordinatorShell title="My Trips" coordinatorName={state.personal.fullName}>
        <div className="h-64 animate-pulse rounded-2xl bg-navy/[0.04]" />
      </CoordinatorShell>
    );
  }

  const upcoming = trips.filter((t) => executions[t.id]?.status === "upcoming");
  const ongoing = trips.filter((t) => executions[t.id]?.status === "ongoing");
  const completed = trips.filter((t) => executions[t.id]?.status === "completed");

  function handleStartTrip(trip: CoordinatorAssignment) {
    startTrip(trip.id);
    reloadExecutions(trips!);
    setViewingTrip(null);
    setSuccessMessage(`"${trip.title}" is now Ongoing.`);
  }

  function handleCompleteTask(trip: CoordinatorAssignment, taskId: ChecklistTaskId) {
    completeChecklistTask(trip.id, taskId);
    reloadExecutions(trips!);
    // Keep the dialog open on the same trip, refreshed with the new
    // execution state, rather than closing it after every single task.
    setViewingTrip(trip);
  }

  function handleCompleteTrip(trip: CoordinatorAssignment) {
    completeTrip(trip.id);
    reloadExecutions(trips!);
    setViewingTrip(null);
    setSuccessMessage(`"${trip.title}" marked Completed.`);
  }

  function Category({
    title,
    icon,
    list,
    emptyTitle,
    emptyDescription,
  }: {
    title: string;
    icon: React.ReactNode;
    list: CoordinatorAssignment[];
    emptyTitle: string;
    emptyDescription: string;
  }) {
    return (
      <div>
        <h3 className="mb-3 flex items-center gap-2 font-heading text-lg font-semibold text-navy">
          {icon}
          {title} <span className="font-body text-sm font-normal text-text-grey">({list.length})</span>
        </h3>
        {list.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-navy/10 bg-white px-6 py-10 text-center">
            <p className="font-body text-sm font-medium text-navy">{emptyTitle}</p>
            <p className="max-w-sm font-body text-xs text-text-grey">{emptyDescription}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
                status={executions[trip.id]?.status ?? "upcoming"}
                onView={setViewingTrip}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <CoordinatorShell title="My Trips" coordinatorName={state.personal.fullName}>
      <div className="flex flex-col gap-8 pb-10">
        <div>
          <h2 className="font-heading text-2xl font-bold text-navy">My Trips</h2>
          <p className="mt-1 font-body text-sm text-text-grey">Assignments you&rsquo;ve accepted for this demo session.</p>
        </div>

        <StatusUpdateBanner message={successMessage} onDismiss={() => setSuccessMessage(null)} />

        {trips.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
              <Map size={24} />
            </span>
            <h3 className="font-heading text-lg font-semibold text-navy">No trips yet</h3>
            <p className="max-w-sm font-body text-sm text-text-grey">
              Accept an assignment from Available Assignments and it will show up here.
            </p>
            <Link href="/coordinator/assignments" className={buttonVariants({ variant: "accent", className: "mt-1" })}>
              View Available Assignments
            </Link>
          </div>
        ) : (
          <>
            <Category
              title="Upcoming"
              icon={<Clock3 size={18} className="text-navy/50" />}
              list={upcoming}
              emptyTitle="No upcoming trips"
              emptyDescription="Trips you've accepted but haven't started yet will appear here."
            />
            <Category
              title="Ongoing"
              icon={<PlayCircle size={18} className="text-navy/50" />}
              list={ongoing}
              emptyTitle="No ongoing trips"
              emptyDescription="Start a trip from Upcoming and it will move here."
            />
            <Category
              title="Completed"
              icon={<CheckCircle2 size={18} className="text-navy/50" />}
              list={completed}
              emptyTitle="No completed trips"
              emptyDescription="Trips you've finished executing will appear here."
            />
          </>
        )}
      </div>

      <TripDetailDialog
        trip={viewingTrip}
        execution={viewingTrip ? executions[viewingTrip.id] ?? getTripExecution(viewingTrip.id) : { assignmentId: "", status: "upcoming", checklist: { bus_arrival: false, hotel_checkin: false, attendance: false } }}
        onClose={() => setViewingTrip(null)}
        onStartTrip={handleStartTrip}
        onCompleteTask={handleCompleteTask}
        onCompleteTrip={handleCompleteTrip}
      />
    </CoordinatorShell>
  );
}
