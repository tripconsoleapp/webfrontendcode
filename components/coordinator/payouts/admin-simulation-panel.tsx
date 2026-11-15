"use client";

import { useState } from "react";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PayoutRecord, formatINR } from "@/lib/coordinator-payouts-mock";

interface AdminSimulationPanelProps {
  payouts: PayoutRecord[];
  onConfirm: (payoutId: string) => void;
}

/**
 * Explicitly NOT part of the normal Coordinator experience — mirrors
 * components/coordinator/incidents/admin-simulation-panel.tsx's isolation
 * approach exactly (same dashed-border/flask-icon/"[Demo]" treatment):
 * exists only so the Pending Confirmation -> Paid transition can be
 * exercised without a real Admin portal or real payment rail, neither of
 * which this phase is allowed to build. Its caller
 * (components/coordinator/payouts-content.tsx) only ever renders it
 * behind the same `?adminSim=1` URL flag every other TripConsole
 * simulation panel uses — there is no button, link, toggle, or setting
 * anywhere in the normal Coordinator UI that reveals or enables it
 * (Task 7: "Never allow the Coordinator's normal interface to modify
 * payout status"). This query parameter provides zero real security or
 * authentication — it is a demo-only visibility switch, nothing more.
 */
export function AdminSimulationPanel({ payouts, onConfirm }: AdminSimulationPanelProps) {
  const [confirmingPayoutId, setConfirmingPayoutId] = useState<string | null>(null);
  const pending = payouts.filter((p) => p.status === "pending_confirmation");
  const confirmingPayout = payouts.find((p) => p.id === confirmingPayoutId) ?? null;

  function handleConfirm() {
    if (confirmingPayoutId) onConfirm(confirmingPayoutId);
    setConfirmingPayoutId(null);
  }

  return (
    <div className="rounded-2xl border border-dashed border-navy/25 bg-navy/[0.02] p-6">
      <div className="flex items-center gap-2.5">
        <FlaskConical size={18} className="text-navy/50" />
        <h3 className="font-heading text-base font-semibold text-navy">Demo Only — Simulated Admin Payout Confirmation</h3>
      </div>
      <p className="mt-1.5 font-body text-sm text-text-grey">
        This panel exists only to test the payout confirmation workflow in this demo. No real money is transferred, no real
        bank/UPI transfer occurs, and this query parameter provides no real authentication — in a real deployment, only
        TripConsole admin staff with real authentication could confirm a payout, never a Coordinator.
      </p>

      {pending.length === 0 ? (
        <p className="mt-4 font-body text-sm text-text-grey">No payouts are currently awaiting a simulated confirmation.</p>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {pending.map((payout) => (
            <div key={payout.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy/10 bg-white p-4">
              <div>
                <p className="font-body text-sm font-medium text-navy">{payout.tripTitle}</p>
                <p className="mt-0.5 font-body text-xs text-text-grey">
                  {payout.payableDays} day{payout.payableDays === 1 ? "" : "s"} &times; {formatINR(payout.dailyRate)} ={" "}
                  {formatINR(payout.totalAmount)}
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => setConfirmingPayoutId(payout.id)}>
                [Demo] Confirm Payout
              </Button>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={confirmingPayout !== null}
        title={confirmingPayout ? `Mark "${confirmingPayout.tripTitle}" payout as Paid?` : ""}
        description={
          confirmingPayout
            ? `This simulates confirming a payout of ${formatINR(confirmingPayout.totalAmount)}. This demo does not transfer any real money.`
            : ""
        }
        confirmLabel="Confirm Payout"
        onConfirm={handleConfirm}
        onCancel={() => setConfirmingPayoutId(null)}
      />
    </div>
  );
}
