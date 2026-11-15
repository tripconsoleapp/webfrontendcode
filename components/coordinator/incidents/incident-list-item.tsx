import { MapPin } from "lucide-react";
import { IncidentRecord } from "@/lib/coordinator-incidents-mock";
import { IncidentCategoryBadge } from "@/components/coordinator/incidents/incident-category-badge";
import { IncidentStatusBadge } from "@/components/coordinator/incidents/incident-status-badge";

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

/** Shared list-item rendering for both the trip-scoped mini list inside
 *  TripDetailDialog and the full cross-trip history on /coordinator/
 *  incidents — Task 5's required fields (title, category, associated
 *  trip, submission date/time, current status) in one place rather than
 *  duplicated markup. `showTrip` is false only inside a dialog that's
 *  already scoped to one trip, where naming it again would be redundant. */
export function IncidentListItem({ incident, showTrip = true }: { incident: IncidentRecord; showTrip?: boolean }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-navy/10 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-body text-sm font-semibold text-navy">{incident.title}</p>
        <IncidentStatusBadge status={incident.status} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <IncidentCategoryBadge category={incident.category} />
        {showTrip && (
          <span className="flex items-center gap-1 font-body text-xs text-text-grey">
            <MapPin size={12} className="shrink-0" />
            {incident.tripTitle}
          </span>
        )}
      </div>
      <p className="font-body text-sm text-navy/70">{incident.description}</p>
      <p className="font-body text-xs text-text-grey">Submitted {formatDateTime(incident.submittedAt)}</p>
    </div>
  );
}
