"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Wallet } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatCurrency } from "@/lib/mock-trips";
import { ParticipantBreakdownEntry, ServicesDraft, getServicesDraft } from "@/lib/listing-draft";
import { computeTripPricing, facilitationChargeLabel } from "@/lib/trip-operations";
import { useFacilitationPercent } from "@/lib/facilitation-charge";
import { useTripContext } from "@/lib/use-trip-context";

/**
 * Phase 17 — the Draft-mode Cost Console. Reuses lib/trip-operations.ts's
 * `computeTripPricing` exactly as components/trips/cost/cost-console.tsx
 * (the post-submission console) already does — this is the SAME engine,
 * never a second implementation. The only thing new here is where it's
 * mounted: previously `computeTripPricing` was never called anywhere
 * inside app/trips/create/** (the Draft builder), so an organizer building
 * a trip never saw a live total until they reached Final Review.
 *
 * Mirrors the MVP's own two-state model (3.1 Collapsed / 3.2 Expanded):
 * collapsed shows Total + Per-Participant; expanded adds the itemized
 * breakdown. Starts collapsed unless `defaultExpanded` says otherwise.
 *
 * Live recalculation: a host page that keeps its own live, not-yet-
 * persisted copy of services/participants (e.g. services-form.tsx's local
 * `services` state before its save-effect commits, or trip-basics-form.tsx's
 * `students`/`staff` counters) can pass `liveServices` /
 * `liveParticipantCount` / `liveParticipantBreakdown` so this component
 * reflects every keystroke immediately. Omit any of them and this
 * component reads the persisted draft itself (via `getServicesDraft()` and
 * `useTripContext()`) — correct for a page that never edits that value
 * itself, and still correct on refresh/remount either way, since both
 * paths ultimately read from the same sessionStorage-backed draft.
 */
export function DraftCostConsole({
  liveServices,
  liveParticipantCount,
  liveParticipantBreakdown,
  defaultExpanded = false,
  className,
}: {
  liveServices?: ServicesDraft;
  liveParticipantCount?: number;
  liveParticipantBreakdown?: ParticipantBreakdownEntry[];
  defaultExpanded?: boolean;
  className?: string;
}) {
  const tripContext = useTripContext();
  const charge = useFacilitationPercent();
  const [ownServices, setOwnServices] = useState<ServicesDraft | null>(null);
  const [expanded, setExpanded] = useState(defaultExpanded);

  useEffect(() => {
    if (!liveServices) setOwnServices(getServicesDraft());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const services = liveServices ?? ownServices;
  const ready = tripContext.ready && services !== null;

  if (!ready) {
    return <div className={cn("h-40 animate-pulse rounded-2xl bg-navy/[0.04]", className)} />;
  }

  const passengerCount = liveParticipantCount ?? tripContext.passengerCount;
  const participantBreakdown = liveParticipantBreakdown ?? tripContext.participantBreakdown;
  const pricing = computeTripPricing(services, { passengerCount, participantBreakdown }, charge.percent);
  const staffExcluded = pricing.pricingParticipantCount !== pricing.totalTravelerCount;

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-navy/10 bg-white", className)}>
      <div className="p-5">
        <p className="flex items-center gap-1.5 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
          <Wallet size={13} className="text-orange" /> Estimated Trip Cost
        </p>
        <p className="mt-1.5 font-heading text-2xl font-bold text-navy">{formatCurrency(pricing.total)}</p>
        <p className="mt-1 font-body text-sm text-navy/80">
          {pricing.pricingParticipantCount > 0 ? `${formatCurrency(pricing.perParticipantCost)} per participant` : "Add participants to see a per-participant cost"}
        </p>
        <p className="mt-0.5 font-body text-xs text-text-grey">
          {pricing.totalTravelerCount} total travelers
          {staffExcluded && ` · pricing basis: ${pricing.pricingParticipantCount} (staff excluded)`}
        </p>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="mt-3 flex items-center gap-1 font-body text-xs font-semibold text-orange"
        >
          {expanded ? "Hide" : "View"} itemized breakdown
          {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-navy/10 bg-navy/[0.02] p-5">
          <div className="flex flex-col gap-2 font-body text-sm text-navy">
            <CostRow label="Vehicle / Transport" value={pricing.serviceTotals.vehicle} />
            <CostRow label="Hotel / Accommodation" value={pricing.serviceTotals.hotel} />
            <CostRow label="Food" value={pricing.serviceTotals.dining} />
            <CostRow label="Activities" value={pricing.serviceTotals.activities} />
            {pricing.contingency > 0 && <CostRow label="Contingency" value={pricing.contingency} />}
            <CostRow label={facilitationChargeLabel(pricing.facilitationPercent)} value={pricing.facilitationCharge} />
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-navy/10 pt-3">
            <span className="font-body text-sm font-semibold text-navy">Final Total</span>
            <span className="font-heading text-lg font-bold text-navy">{formatCurrency(pricing.total)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function CostRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-text-grey">{label}</span>
      <span className={cn("font-medium", value === 0 && "text-text-grey/60")}>{value > 0 ? formatCurrency(value) : "—"}</span>
    </div>
  );
}
