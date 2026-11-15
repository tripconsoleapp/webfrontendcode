import { TripExecutionStatus } from "@/lib/coordinator-trip-execution-mock";

export const TRIP_STATUS_LABEL: Record<TripExecutionStatus, string> = {
  upcoming: "Accepted – Upcoming",
  ongoing: "Ongoing",
  completed: "Completed",
};

const TRIP_STATUS_BADGE_CLASS: Record<TripExecutionStatus, string> = {
  upcoming: "bg-mint/40 text-navy",
  ongoing: "bg-orange/15 text-orange",
  completed: "bg-navy/10 text-navy",
};

export function TripStatusBadge({ status }: { status: TripExecutionStatus }) {
  return (
    <span className={`inline-flex w-fit shrink-0 items-center rounded-full px-2.5 py-1 font-body text-xs font-semibold ${TRIP_STATUS_BADGE_CLASS[status]}`}>
      {TRIP_STATUS_LABEL[status]}
    </span>
  );
}
