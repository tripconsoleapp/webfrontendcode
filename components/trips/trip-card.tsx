import Link from "next/link";
import { ArrowRight, Calendar, Users } from "lucide-react";
import { formatRupees } from "@/lib/plan/estimate";
import type { PlanTripRow } from "@/lib/plan/trips";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateRange(start: string | null, end: string | null) {
  if (!start) return "Dates not set";
  if (!end || end === start) return formatDate(start);
  return `${formatDate(start)} – ${formatDate(end)}`;
}

/** A plain row, not an image card — this app's trips have no photos of
 *  their own, and the brand guidance here is lists over identical cards. */
export function TripCard({ row }: { row: PlanTripRow }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-4">
      <Link href={row.href} className="group min-w-0 flex-1">
        <p className="font-serif text-base text-navy group-hover:underline">{row.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-sm text-text-grey">
          <span className="flex items-center gap-1.5">
            <Calendar size={13} /> {formatDateRange(row.startDate, row.endDate)}
          </span>
          <span className="flex items-center gap-1.5">
            <Users size={13} /> {row.groupSize}
          </span>
        </div>
      </Link>
      {row.amount !== null && (
        <span className="shrink-0 font-body text-sm font-medium text-navy tabular-nums">{formatRupees(row.amount)}</span>
      )}
      <Link
        href={row.actionHref}
        className="flex shrink-0 items-center gap-1 font-body text-sm font-semibold text-navy transition-colors hover:text-orange"
      >
        {row.actionLabel} <ArrowRight size={13} />
      </Link>
    </div>
  );
}
