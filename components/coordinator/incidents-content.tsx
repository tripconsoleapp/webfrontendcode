"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, UserCog } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CoordinatorShell } from "@/components/layout/coordinator/coordinator-shell";
import { useCoordinatorOnboardingState } from "@/lib/use-coordinator-onboarding-state";
import { IncidentRecord, getIncidents, getIncidentCounts, simulateIncidentStatusChange } from "@/lib/coordinator-incidents-mock";
import { IncidentListItem } from "@/components/coordinator/incidents/incident-list-item";
import { AdminSimulationPanel } from "@/components/coordinator/incidents/admin-simulation-panel";
import { CollapsibleSection } from "@/components/coordinator/collapsible-section";

/**
 * /coordinator/incidents — Phase 14's cross-trip Incident History (Task
 * 5: "The Coordinator must be able to view previously submitted
 * reports"). Reads lib/coordinator-incidents-mock.ts directly; nothing
 * here can create, edit, or delete a record — the only way a Coordinator
 * adds one is the Report Incident form inside an Ongoing trip's detail
 * dialog (components/coordinator/trips/trip-detail-dialog.tsx).
 *
 * Phase 5 (Field Ops redesign): replaces the 4-metric-card row with a
 * severity/urgency-oriented layout — open incidents (submitted or under
 * review) stay front and center with an orange accent; resolved ones move
 * into a collapsed archive so the page reads "what still needs attention"
 * first. Every count and record still comes from the same
 * lib/coordinator-incidents-mock.ts calls as before this phase.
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
  const open = sorted.filter((i) => i.status === "submitted" || i.status === "under_review");
  const resolved = sorted.filter((i) => i.status === "resolved");

  return (
    <CoordinatorShell title="Incidents" coordinatorName={state.personal.fullName}>
      <div className="flex flex-col gap-6 pb-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-navy">Incident History</h2>
            <p className="mt-1 font-body text-sm text-text-grey">
              Reports you&rsquo;ve submitted during Ongoing trips for this demo session. Reports cannot be edited or deleted
              once submitted.
            </p>
          </div>
          {counts.total > 0 && (
            <p className="font-body text-sm text-navy">
              <span className="font-heading text-lg font-bold">{counts.total}</span> <span className="text-text-grey">total reported</span>
            </p>
          )}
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
          <>
            <div>
              <h3 className="mb-3 flex items-center gap-2 font-heading text-base font-semibold text-navy">
                <AlertTriangle size={17} className="text-orange" />
                Open Incidents <span className="font-body text-sm font-normal text-text-grey">({open.length})</span>
              </h3>
              {open.length === 0 ? (
                <div className="flex items-center gap-2.5 rounded-2xl border border-mint/50 bg-mint/15 px-5 py-4">
                  <CheckCircle2 size={18} className="shrink-0 text-navy" />
                  <p className="font-body text-sm text-navy">Nothing open right now — every reported incident has been resolved.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {open.map((incident) => (
                    <IncidentListItem key={incident.id} incident={incident} />
                  ))}
                </div>
              )}
            </div>

            {resolved.length > 0 && (
              <CollapsibleSection title={`Resolved Incidents (${resolved.length})`} icon={<CheckCircle2 size={16} className="text-navy/50" />}>
                <div className="flex flex-col gap-3">
                  {resolved.map((incident) => (
                    <IncidentListItem key={incident.id} incident={incident} />
                  ))}
                </div>
              </CollapsibleSection>
            )}
          </>
        )}

        {adminSimEnabled && <AdminSimulationPanel incidents={incidents} onAdvance={handleAdvance} />}
      </div>
    </CoordinatorShell>
  );
}
