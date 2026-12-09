import { TripExecutionStatus } from "@/lib/coordinator-trip-execution-mock";

export const TRIP_STATUS_LABEL: Record<TripExecutionStatus, string> = {
  upcoming: "Accepted – Upcoming",
  ongoing: "Ongoing",
  completed: "Completed",
};

/** Phase 4 (Field Ops redesign): Upcoming = navy, Ongoing = orange,
 *  Completed = mint — the explicit status-color mapping the redesign
 *  brief calls for, replacing the earlier navy/orange/mint arrangement. */
const TRIP_STATUS_BADGE_CLASS: Record<TripExecutionStatus, string> = {
  upcoming: "bg-navy/10 text-navy",
  ongoing: "bg-orange/15 text-orange",
  completed: "bg-mint/40 text-navy",
};

export function TripStatusBadge({ status }: { status: TripExecutionStatus }) {
  return (
    <span className={`inline-flex w-fit shrink-0 items-center rounded-full px-2.5 py-1 font-body text-xs font-semibold ${TRIP_STATUS_BADGE_CLASS[status]}`}>
      {TRIP_STATUS_LABEL[status]}
    </span>
  );
}
