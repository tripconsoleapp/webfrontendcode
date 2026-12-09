"use client";

import { Fragment, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { PayoutRecord, formatINR } from "@/lib/coordinator-payouts-mock";
import { PayoutStatusBadge } from "@/components/coordinator/payouts/payout-status-badge";
import { TripTypeBadge } from "@/components/coordinator/assignments/assignment-card";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function Breakdown({ payout }: { payout: PayoutRecord }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-navy/[0.03] px-4 py-3">
      <div className="flex items-center gap-2">
        <TripTypeBadge tripType={payout.tripType} />
      </div>
      <p className="font-body text-sm text-navy">
        {payout.payableDays} day{payout.payableDays === 1 ? "" : "s"} &times; {formatINR(payout.dailyRate)}/day ={" "}
        <span className="font-semibold">{formatINR(payout.totalAmount)}</span>
      </p>
    </div>
  );
}

/**
 * Phase 5 (Field Ops redesign) — a compact ledger: one summary row per
 * payout (trip, completed date, total, status), expandable to reveal the
 * payable-days x daily-rate breakdown. A real `<table>` on desktop,
 * stacked cards on mobile/tablet — same dual-rendering split already
 * established elsewhere in this app. No calculation changes: every number
 * shown is read straight from the existing `PayoutRecord`.
 */
export function PayoutsList({ payouts }: { payouts: PayoutRecord[] }) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <>
      <div className="hidden rounded-2xl border border-navy/10 bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead className="border-b border-navy/10 bg-navy/[0.02]">
              <tr>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Trip</th>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Completed On</th>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Total Amount</th>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {payouts.map((payout) => {
                const isOpen = expanded.has(payout.id);
                return (
                  <Fragment key={payout.id}>
                    <tr
                      className="cursor-pointer transition-colors hover:bg-navy/[0.015]"
                      onClick={() => toggle(payout.id)}
                    >
                      <td className="px-5 py-4">
                        <p className="font-body text-sm font-semibold text-navy">{payout.tripTitle}</p>
                        <p className="mt-0.5 font-body text-xs text-text-grey">{payout.destination}</p>
                      </td>
                      <td className="px-5 py-4 font-body text-sm text-navy">{formatDate(payout.completedDate)}</td>
                      <td className="px-5 py-4 font-body text-sm font-semibold text-navy">{formatINR(payout.totalAmount)}</td>
                      <td className="px-5 py-4">
                        <PayoutStatusBadge status={payout.status} />
                      </td>
                      <td className="px-5 py-4">
                        <ChevronDown size={16} className={cn("text-navy/40 transition-transform", isOpen && "rotate-180")} />
                      </td>
                    </tr>
                    {isOpen && (
                      <tr>
                        <td colSpan={5} className="bg-navy/[0.02] px-5 py-3">
                          <Breakdown payout={payout} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-col gap-4 md:hidden">
        {payouts.map((payout) => {
          const isOpen = expanded.has(payout.id);
          return (
            <div key={payout.id} className="overflow-hidden rounded-2xl border border-navy/10 bg-white">
              <button type="button" onClick={() => toggle(payout.id)} className="flex w-full flex-col gap-3 p-4 text-left">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-body text-sm font-semibold text-navy">{payout.tripTitle}</p>
                    <p className="mt-0.5 truncate font-body text-xs text-text-grey">{payout.destination}</p>
                  </div>
                  <PayoutStatusBadge status={payout.status} />
                </div>
                <div className="flex items-center justify-between border-t border-navy/10 pt-3">
                  <div>
                    <p className="font-body text-[11px] font-semibold uppercase tracking-wide text-text-grey">Completed On</p>
                    <p className="font-body text-sm text-navy">{formatDate(payout.completedDate)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-body text-[11px] font-semibold uppercase tracking-wide text-text-grey">Total Amount</p>
                    <p className="font-body text-sm font-semibold text-navy">{formatINR(payout.totalAmount)}</p>
                  </div>
                  <ChevronDown size={16} className={cn("shrink-0 text-navy/40 transition-transform", isOpen && "rotate-180")} />
                </div>
              </button>
              {isOpen && (
                <div className="border-t border-navy/10 p-4 pt-3">
                  <Breakdown payout={payout} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
