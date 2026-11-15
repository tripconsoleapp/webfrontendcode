"use client";

import { FlaskConical } from "lucide-react";
import { IncidentRecord, INCIDENT_STATUS_LABEL } from "@/lib/coordinator-incidents-mock";
import { IncidentCategoryBadge } from "@/components/coordinator/incidents/incident-category-badge";

interface AdminSimulationPanelProps {
  incidents: IncidentRecord[];
  onAdvance: (incidentId: string, next: "under_review" | "resolved") => void;
}

/**
 * Explicitly NOT part of the normal Coordinator experience — mirrors
 * components/coordinator/verification/admin-simulation-panel.tsx's
 * isolation approach exactly (same dashed-border/flask-icon/"[Demo]"
 * treatment): exists only so the Submitted -> Under Review -> Resolved
 * lifecycle can be exercised without a real Admin portal, which this
 * phase is explicitly told not to build. Its caller
 * (components/coordinator/incidents-content.tsx) only ever renders it
 * behind the same `?adminSim=1` URL flag every other TripConsole
 * simulation panel uses — there is no button, link, toggle, or setting
 * anywhere in the normal Coordinator UI that reveals or enables it, and a
 * Coordinator can never change an incident's status through any other
 * control (Task 6/13).
 */
export function AdminSimulationPanel({ incidents, onAdvance }: AdminSimulationPanelProps) {
  const actionable = incidents.filter((i) => i.status === "submitted" || i.status === "under_review");

  return (
    <div className="rounded-2xl border border-dashed border-navy/25 bg-navy/[0.02] p-6">
      <div className="flex items-center gap-2.5">
        <FlaskConical size={18} className="text-navy/50" />
        <h3 className="font-heading text-base font-semibold text-navy">Demo Only — Simulated Admin Review</h3>
      </div>
      <p className="mt-1.5 font-body text-sm text-text-grey">
        This panel exists only to test the incident status lifecycle in this demo. In a real deployment, only TripConsole
        admin staff can review or update an incident&rsquo;s status — Coordinators never can, here or otherwise. No real
        Admin has been notified by anything in this demo.
      </p>

      {actionable.length === 0 ? (
        <p className="mt-4 font-body text-sm text-text-grey">No incidents are currently awaiting a simulated review.</p>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {actionable.map((incident) => (
            <div key={incident.id} className="rounded-xl border border-navy/10 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-body text-sm font-medium text-navy">{incident.title}</p>
                  <IncidentCategoryBadge category={incident.category} />
                </div>
                <span className="font-body text-xs text-text-grey">Currently: {INCIDENT_STATUS_LABEL[incident.status]}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {incident.status === "submitted" && (
                  <button
                    type="button"
                    onClick={() => onAdvance(incident.id, "under_review")}
                    className="rounded-full border border-navy/15 px-3.5 py-1.5 font-body text-xs font-semibold text-navy hover:bg-navy/5"
                  >
                    [Demo] Move to Under Review
                  </button>
                )}
                {incident.status === "under_review" && (
                  <button
                    type="button"
                    onClick={() => onAdvance(incident.id, "resolved")}
                    className="rounded-full bg-navy px-3.5 py-1.5 font-body text-xs font-semibold text-white hover:bg-navy/90"
                  >
                    [Demo] Mark Resolved
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
