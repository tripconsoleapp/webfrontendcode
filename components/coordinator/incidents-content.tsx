"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, UserCog } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CoordinatorShell } from "@/components/layout/coordinator/coordinator-shell";
import { useCoordinatorOnboardingState } from "@/lib/use-coordinator-onboarding-state";
import { IncidentRecord, getIncidents, getIncidentCounts, simulateIncidentStatusChange } from "@/lib/coordinator-incidents-mock";
import { IncidentListItem } from "@/components/coordinator/incidents/incident-list-item";
import { AdminSimulationPanel } from "@/components/coordinator/incidents/admin-simulation-panel";

/**
 * /coordinator/incidents — Phase 14's cross-trip Incident History (Task
 * 5: "The Coordinator must be able to view previously submitted
 * reports"). Reads lib/coordinator-incidents-mock.ts directly; nothing
 * here can create, edit, or delete a record — the only way a Coordinator
 * adds one is the Report Incident form inside an Ongoing trip's detail
 * dialog (components/coordinator/trips/trip-detail-dialog.tsx).
 */
export function IncidentsContent() {
  const { state, loaded } = useCoordinatorOnboardingState();
  const searchParams = useSearchParams();
  // Same explicit, undocumented-in-UI gate as every other TripConsole
  // simulation panel (verification's admin-simulation-panel.tsx) — never
  // shown or hinted at anywhere in the normal Coordinator workflow.
  const adminSimEnabled = searchParams.get("adminSim") === "1";

  const [incidents, setIncidents] = useState<IncidentRecord[] | null>(null);

  useEffect(() => {
    if (loaded && state && state.step === "complete") {
      setIncidents(getIncidents());
    }
  }, [loaded, state]);

  function handleAdvance(incidentId: string, next: "under_review" | "resolved") {
    setIncidents(simulateIncidentStatusChange(incidentId, next));
  }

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
          Complete Field Coordinator onboarding first to see incident reports.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Field Coordinator Onboarding
        </Link>
      </div>
    );
  }

  if (incidents === null) {
    return (
      <CoordinatorShell title="Incidents" coordinatorName={state.personal.fullName}>
        <div className="h-64 animate-pulse rounded-2xl bg-navy/[0.04]" />
      </CoordinatorShell>
    );
  }

  const counts = getIncidentCounts(incidents);
  const sorted = [...incidents].sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

  return (
    <CoordinatorShell title="Incidents" coordinatorName={state.personal.fullName}>
      <div className="flex flex-col gap-8 pb-10">
        <div>
          <h2 className="font-heading text-2xl font-bold text-navy">Incident History</h2>
          <p className="mt-1 font-body text-sm text-text-grey">
            Reports you&rsquo;ve submitted during Ongoing trips for this demo session. Reports cannot be edited or deleted
            once submitted.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: "Total Reported", value: counts.total },
            { label: "Submitted", value: counts.submitted },
            { label: "Under Review", value: counts.underReview },
            { label: "Resolved", value: counts.resolved },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-navy/10 bg-white p-6">
              <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{stat.label}</p>
              <p className="mt-2 font-heading text-2xl font-bold text-navy">{stat.value}</p>
            </div>
          ))}
        </div>

        {sorted.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
              <AlertTriangle size={24} />
            </span>
            <h3 className="font-heading text-lg font-semibold text-navy">No incidents reported</h3>
            <p className="max-w-sm font-body text-sm text-text-grey">
              Open an Ongoing trip from My Trips and use Report Incident if something needs flagging.
            </p>
            <Link href="/coordinator/trips" className={buttonVariants({ variant: "accent", className: "mt-1" })}>
              Go to My Trips
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {sorted.map((incident) => (
              <IncidentListItem key={incident.id} incident={incident} />
            ))}
          </div>
        )}

        {adminSimEnabled && <AdminSimulationPanel incidents={incidents} onAdvance={handleAdvance} />}
      </div>
    </CoordinatorShell>
  );
}
