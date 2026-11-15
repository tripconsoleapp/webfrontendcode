"use client";

import { useState } from "react";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CoordinatorVerificationStatus } from "@/lib/coordinator-onboarding";
import {
  VerificationRequirementRecord,
  ALL_SLOTS,
  REVIEW_STATUS_LABEL,
  isLevel1Complete,
  isLevel2Complete,
} from "@/lib/coordinator-verification-mock";

interface AdminSimulationPanelProps {
  records: VerificationRequirementRecord[];
  verificationLevel: CoordinatorVerificationStatus;
  onAdvanceRequirement: (slotId: string, next: "under_review" | "approved" | "rejected", reason?: string) => void;
  onGrantLevel: (level: "basic_verified" | "fully_verified") => void;
}

/**
 * Explicitly NOT part of the normal Coordinator experience — mirrors
 * components/operator/verification/admin-simulation-panel.tsx's isolation
 * approach exactly (same visual treatment, same reasoning): this exists
 * only so the full review lifecycle can be tested without a real Admin
 * portal. Its caller (components/coordinator/verification-content.tsx)
 * only ever renders it behind the same `?adminSim=1` URL flag the
 * Operator verification module uses — there is no button, link, toggle,
 * or setting anywhere in the normal Coordinator UI that reveals or
 * enables it.
 */
export function AdminSimulationPanel({ records, verificationLevel, onAdvanceRequirement, onGrantLevel }: AdminSimulationPanelProps) {
  const [rejectingSlot, setRejectingSlot] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const actionable = records.filter((r) => r.status === "submitted" || r.status === "under_review");
  const level1Ready = isLevel1Complete(records);
  const level2Ready = isLevel2Complete(records);

  function submitRejection(slotId: string) {
    onAdvanceRequirement(slotId, "rejected", reason.trim() || "This submission did not meet verification requirements.");
    setRejectingSlot(null);
    setReason("");
  }

  return (
    <div className="rounded-2xl border border-dashed border-navy/25 bg-navy/[0.02] p-6">
      <div className="flex items-center gap-2.5">
        <FlaskConical size={18} className="text-navy/50" />
        <h3 className="font-heading text-base font-semibold text-navy">Demo Only — Simulated Admin Review</h3>
      </div>
      <p className="mt-1.5 font-body text-sm text-text-grey">
        This panel exists only to test the verification workflow in this demo. In a real deployment, only TripConsole admin
        staff can review submissions or change a Coordinator&rsquo;s verification level — Coordinators never can, here or
        otherwise.
      </p>

      {actionable.length === 0 ? (
        <p className="mt-4 font-body text-sm text-text-grey">No submissions are currently awaiting a simulated review.</p>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {actionable.map((record) => {
            const slot = ALL_SLOTS.find((s) => s.id === record.slotId);
            return (
              <div key={record.slotId} className="rounded-xl border border-navy/10 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-body text-sm font-medium text-navy">{slot?.name ?? record.slotId}</p>
                  <span className="font-body text-xs text-text-grey">Currently: {REVIEW_STATUS_LABEL[record.status]}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {record.status === "submitted" && (
                    <button
                      type="button"
                      onClick={() => onAdvanceRequirement(record.slotId, "under_review")}
                      className="rounded-full border border-navy/15 px-3.5 py-1.5 font-body text-xs font-semibold text-navy hover:bg-navy/5"
                    >
                      [Demo] Move to Under Review
                    </button>
                  )}
                  {record.status === "under_review" && (
                    <>
                      <button
                        type="button"
                        onClick={() => onAdvanceRequirement(record.slotId, "approved")}
                        className="rounded-full bg-navy px-3.5 py-1.5 font-body text-xs font-semibold text-white hover:bg-navy/90"
                      >
                        [Demo] Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectingSlot(record.slotId)}
                        className="rounded-full border border-destructive/30 px-3.5 py-1.5 font-body text-xs font-semibold text-destructive hover:bg-destructive-soft"
                      >
                        [Demo] Reject
                      </button>
                    </>
                  )}
                </div>

                {rejectingSlot === record.slotId && (
                  <div className="mt-3 flex flex-col gap-2">
                    <input
                      type="text"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Fictional rejection reason for this demo"
                      className="rounded-lg border border-navy/10 px-3 py-2 font-body text-sm text-navy focus:border-navy/30 focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <button type="button" onClick={() => submitRejection(record.slotId)} className="rounded-full bg-destructive px-3.5 py-1.5 font-body text-xs font-semibold text-white hover:bg-destructive-hover">
                        Confirm Rejection
                      </button>
                      <button type="button" onClick={() => setRejectingSlot(null)} className="rounded-full border border-navy/15 px-3.5 py-1.5 font-body text-xs font-semibold text-navy hover:bg-navy/5">
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-5 border-t border-navy/10 pt-4">
        <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Verification Level</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {verificationLevel === "unverified" && (
            <Button type="button" variant="outline" size="sm" disabled={!level1Ready} onClick={() => onGrantLevel("basic_verified")}>
              [Demo] Grant Basic Verified
            </Button>
          )}
          {verificationLevel === "basic_verified" && (
            <Button type="button" variant="outline" size="sm" disabled={!level2Ready} onClick={() => onGrantLevel("fully_verified")}>
              [Demo] Grant Fully Verified
            </Button>
          )}
          {verificationLevel === "fully_verified" && <p className="font-body text-sm text-text-grey">Already at the highest level.</p>}
        </div>
        {verificationLevel === "unverified" && !level1Ready && (
          <p className="mt-2 font-body text-xs text-text-grey">All 4 Level 1 requirements must be Approved first.</p>
        )}
        {verificationLevel === "basic_verified" && !level2Ready && (
          <p className="mt-2 font-body text-xs text-text-grey">An approved, unexpired PCC or Institutional Reference Letter is required first.</p>
        )}
      </div>
    </div>
  );
}
