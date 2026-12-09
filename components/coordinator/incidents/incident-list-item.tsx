import { Clock3, HelpCircle, Hotel, MapPin, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import { IncidentCategory, IncidentRecord } from "@/lib/coordinator-incidents-mock";
import { IncidentCategoryBadge } from "@/components/coordinator/incidents/incident-category-badge";
import { IncidentStatusBadge } from "@/components/coordinator/incidents/incident-status-badge";

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

const CATEGORY_ICON: Record<IncidentCategory, typeof Clock3> = {
  delay: Clock3,
  accommodation_issue: Hotel,
  safety_concern: ShieldAlert,
  other: HelpCircle,
};

/** Phase 5 (Field Ops redesign): an orange left accent for a still-open
 *  incident (submitted or under review), mint for resolved — status reads
 *  at a glance before the badge text is parsed, matching the accent
 *  pattern used elsewhere in this portal. */
function isOpen(status: IncidentRecord["status"]) {
  return status === "submitted" || status === "under_review";
}

/** Shared list-item rendering for both the trip-scoped mini list inside
 *  TripDetailDialog and the full cross-trip history on /coordinator/
 *  incidents — Task 5's required fields (title, category, associated
 *  trip, submission date/time, current status) in one place rather than
 *  duplicated markup. `showTrip` is false only inside a dialog that's
 *  already scoped to one trip, where naming it again would be redundant. */
export function IncidentListItem({ incident, showTrip = true }: { incident: IncidentRecord; showTrip?: boolean }) {
  const CategoryIcon = CATEGORY_ICON[incident.category];
  const open = isOpen(incident.status);

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-xl border border-l-4 bg-white p-4",
        open ? "border-l-orange border-navy/10" : "border-l-mint border-navy/10"
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="flex items-center gap-2 font-body text-sm font-semibold text-navy">
          <CategoryIcon size={15} className={cn("shrink-0", open ? "text-orange" : "text-navy/40")} />
          {incident.title}
        </p>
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
