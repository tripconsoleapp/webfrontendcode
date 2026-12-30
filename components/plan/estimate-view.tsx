"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { ArrowLeft, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { computeBudgetLevers, computeEstimate, estimateValidUntil, formatRupees } from "@/lib/plan/estimate";
import { getEffectiveItinerary } from "@/lib/plan/itinerary";
import { useTripDraft } from "@/lib/plan/trip-draft";
import type { BudgetBasis } from "@/lib/plan/types";

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function formatLongDate(d: Date): string {
  return `${d.getDate()} ${MONTH_LABELS[d.getMonth()]} ${d.getFullYear()}`;
}

export function EstimateView() {
  const { draft, isHydrated, setBudget, setEstimateGeneratedAt } = useTripDraft();
  const itinerary = useMemo(() => getEffectiveItinerary(draft), [draft]);

  useEffect(() => {
    // Guarded on isHydrated — before that, draft/setEstimateGeneratedAt
    // point at the SSR-safe "guest" store, not the real user's (see
    // lib/plan/trip-draft.tsx), so writing here would stamp the wrong draft.
    if (isHydrated && !draft.estimateGeneratedAt) {
      setEstimateGeneratedAt(new Date().toISOString());
    }
  }, [isHydrated, draft.estimateGeneratedAt, setEstimateGeneratedAt]);

  if (!isHydrated) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="h-7 w-40 animate-pulse rounded bg-navy/10" />
        <div className="mt-8 flex flex-col gap-3">
          <div className="h-24 animate-pulse rounded-xl bg-navy/5" />
          <div className="h-24 animate-pulse rounded-xl bg-navy/5" />
        </div>
      </main>
    );
  }

  if (!itinerary) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <Link href="/plan/services" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
          <ArrowLeft size={15} />
          Back to services
        </Link>
        <h1 className="mt-4 text-2xl font-semibold text-navy">Estimate</h1>
        <p className="mt-4 text-base text-text-grey">
          There&apos;s nothing to estimate yet — go back and add a few places first.
        </p>
      </main>
    );
  }

  const estimate = computeEstimate(draft, itinerary);
  const levers = computeBudgetLevers(draft, itinerary, estimate);
  const overBudget =
    draft.budgetPerHead !== null && estimate.groupTotal > 0 && estimate.perHeadHigh > draft.budgetPerHead;
  const generatedAt = draft.estimateGeneratedAt ?? new Date().toISOString();
  const validUntil = estimateValidUntil(generatedAt);

  const lineGroups: { label: string; lines: { label: string; detail?: string; checkInOut?: string; amount: number }[]; total: number }[] = [
    { label: "Stay", lines: estimate.stayLines, total: estimate.stayTotal },
    { label: "Vehicle", lines: estimate.vehicleLines, total: estimate.vehicleTotal },
    {
      label: "Meals",
      lines: estimate.mealsTotal > 0 ? [{ label: "Meals, all selected days", amount: estimate.mealsTotal }] : [],
      total: estimate.mealsTotal,
    },
    { label: "Activities", lines: estimate.activitiesLines, total: estimate.activitiesTotal },
  ];

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link href="/plan/services" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
        <ArrowLeft size={15} />
        Back to services
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold text-navy">Estimate</h1>
        <Badge variant="orange" className="normal-case tracking-normal">Estimate</Badge>
      </div>
      <p className="mt-1 text-sm text-text-grey">
        Valid until {formatLongDate(validUntil)} — rates may change after that.
      </p>

      <div className="mt-6 flex flex-col">
        {lineGroups.map((group) => (
          <div key={group.label} className="border-b border-navy/10 py-4 last:border-b-0">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-text-grey">{group.label}</h2>
              <span className="text-sm font-medium tabular-nums text-navy">{formatRupees(group.total)}</span>
            </div>
            {group.lines.length === 0 ? (
              <p className="mt-1.5 text-sm text-text-grey">Nothing selected.</p>
            ) : (
              <div className="mt-2 flex flex-col gap-1">
                {group.lines.map((line, i) => (
                  <div key={`${line.label}-${i}`} className="flex flex-col gap-0.5">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-sm text-navy">
                        {line.label}
                        {line.detail && <span className="text-text-grey"> · {line.detail}</span>}
                      </span>
                      <span className="shrink-0 text-sm tabular-nums text-text-grey">{formatRupees(line.amount)}</span>
                    </div>
                    {line.checkInOut && (
                      <p className="flex items-center gap-1.5 text-xs text-text-grey">
                        <Clock size={11} className="shrink-0" />
                        {line.checkInOut}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-baseline justify-between border-t-2 border-navy/20 pt-4">
        <span className="text-base font-semibold text-navy">Total (estimate range)</span>
        <span className="text-lg font-semibold tabular-nums text-navy">
          {formatRupees(estimate.rangeLow)} – {formatRupees(estimate.rangeHigh)}
        </span>
      </div>
      {estimate.groupTotal > 0 && (
        <div className="mt-1 flex items-baseline justify-between">
          <span className="text-sm text-text-grey">
            Per head ({estimate.groupTotal} {estimate.groupTotal === 1 ? "traveller" : "travellers"})
          </span>
          <span className="text-sm tabular-nums text-text-grey">
            {formatRupees(estimate.perHeadLow)} – {formatRupees(estimate.perHeadHigh)}
          </span>
        </div>
      )}

      <div className="mt-8 rounded-xl bg-navy/[0.03] px-4 py-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
          <Input
            type="number"
            label="Budget per head"
            placeholder="e.g. 3500"
            value={draft.budgetPerHead ?? ""}
            onChange={(e) => setBudget(e.target.value ? Number(e.target.value) : null, draft.budgetBasis)}
          />
          <Select
            label="Per"
            value={draft.budgetBasis}
            onChange={(e) => setBudget(draft.budgetPerHead, e.target.value as BudgetBasis)}
          >
            <option value="perRoomNight">Room / night</option>
            <option value="perHeadNight">Head / night</option>
          </Select>
        </div>

        {overBudget && (
          <div className="mt-4">
            <p className="text-sm text-orange">
              This is above the {formatRupees(draft.budgetPerHead ?? 0)} per-head budget. Ways to bring it down:
            </p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {levers.map((lever) => (
                <li key={lever.label} className="flex items-baseline justify-between text-sm text-navy">
                  <span>{lever.label}</span>
                  <span className="tabular-nums text-text-grey">Saves ~{formatRupees(lever.saving)}</span>
                </li>
              ))}
              {levers.length === 0 && <li className="text-sm text-text-grey">No further adjustments available here.</li>}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/plan/services" className={buttonVariants({ variant: "outline", className: "sm:flex-1" })}>
          Back to services
        </Link>
        <Link href="/plan/share" className={buttonVariants({ variant: "outline", className: "sm:flex-1" })}>
          Share this plan
        </Link>
        <Link href="/plan/request" className={buttonVariants({ variant: "primary", className: "sm:flex-1" })}>
          Send request to Trip.Console
        </Link>
      </div>
    </main>
  );
}
