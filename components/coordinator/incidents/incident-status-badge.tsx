import { IncidentStatus, INCIDENT_STATUS_LABEL, INCIDENT_STATUS_BADGE_CLASS } from "@/lib/coordinator-incidents-mock";

export function IncidentStatusBadge({ status }: { status: IncidentStatus }) {
  return (
    <span className={`inline-flex w-fit items-center rounded-full px-2.5 py-1 font-body text-xs font-semibold ${INCIDENT_STATUS_BADGE_CLASS[status]}`}>
      {INCIDENT_STATUS_LABEL[status]}
    </span>
  );
}
