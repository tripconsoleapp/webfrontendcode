"use client";

import { useState } from "react";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OperatorFormalVerificationLevel } from "@/lib/operator-onboarding";
import {
  VerificationDocument,
  REQUIRED_DOCUMENT_SLOTS,
  DOCUMENT_STATUS_LABEL,
  isEligibleForVerified,
} from "@/lib/operator-verification-mock";

interface AdminSimulationPanelProps {
  documents: VerificationDocument[];
  formalLevel: OperatorFormalVerificationLevel;
  onAdvanceDocument: (slotId: string, next: "under_review" | "approved" | "rejected", reason?: string) => void;
  onGrantLevel: (level: "verified" | "trusted") => void;
}

/**
 * Explicitly NOT part of the normal Operator experience — this exists only
 * so this demo's full review lifecycle (Submitted -> Under Review ->
 * Approved/Rejected, and the resulting formal-level change) can be tested
 * without a real Admin portal, which this phase is told not to build.
 * Visually isolated (dashed border, muted background, flask icon, an
 * explicit "demo simulation only" label on every control) so it reads
 * unambiguously as a QA harness, never as something a real Operator could
 * use to approve their own documents or grant their own verification
 * level — see Task 6/9's explicit restriction on exactly that.
 *
 * Phase 8: this component no longer decides its own visibility — its
 * caller (components/operator/verification-content.tsx) only ever renders
 * it when the URL carries the separate, undocumented `?adminSim=1` flag.
 * That is the ONLY way to reach these controls; there is no button, link,
 * toggle, or setting anywhere in the normal Operator UI that reveals or
 * enables this flag. This file still assumes it's only ever mounted when
 * that gate has already passed — it doesn't re-check the flag itself,
 * since the single check at the call site is the one source of truth for
 * "is this demo/dev mode."
 */
export function AdminSimulationPanel({ documents, formalLevel, onAdvanceDocument, onGrantLevel }: AdminSimulationPanelProps) {
  const [rejectingSlot, setRejectingSlot] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const actionable = documents.filter((d) => d.status === "submitted" || d.status === "under_review");
  const eligibleForVerified = isEligibleForVerified(documents);

  function submitRejection(slotId: string) {
    onAdvanceDocument(slotId, "rejected", reason.trim() || "Document did not meet verification requirements.");
    setRejectingSlot(null);
    setReason("");
  }

  return (
    <div className="rounded-2xl border border-dashed border-navy/25 bg-navy/[0.02] p-6">
      <div className="flex items-center gap-2.5">
        <FlaskConical size={18} className="text-navy/50" />
        <h3 className="font-heading text-base font-semibold text-navy">Simulate Admin Review (Demo Only)</h3>
      </div>
      <p className="mt-1.5 font-body text-sm text-text-grey">
        This panel exists only to test the verification workflow in this demo. In a real deployment, only TripConsole admin
        staff can review documents or change an operator&rsquo;s verification level — operators never can, here or
        otherwise.
      </p>

      {actionable.length === 0 ? (
        <p className="mt-4 font-body text-sm text-text-grey">No documents are currently awaiting a simulated review.</p>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {actionable.map((doc) => {
            const slot = REQUIRED_DOCUMENT_SLOTS.find((s) => s.id === doc.slotId);
            return (
              <div key={doc.slotId} className="rounded-xl border border-navy/10 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-body text-sm font-medium text-navy">{slot?.name ?? doc.documentName}</p>
                  <span className="font-body text-xs text-text-grey">Currently: {DOCUMENT_STATUS_LABEL[doc.status]}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {doc.status === "submitted" && (
                    <button
                      type="button"
                      onClick={() => onAdvanceDocument(doc.slotId, "under_review")}
                      className="rounded-full border border-navy/15 px-3.5 py-1.5 font-body text-xs font-semibold text-navy hover:bg-navy/5"
                    >
                      [Demo] Move to Under Review
                    </button>
                  )}
                  {doc.status === "under_review" && (
                    <>
                      <button
                        type="button"
                        onClick={() => onAdvanceDocument(doc.slotId, "approved")}
                        className="rounded-full bg-navy px-3.5 py-1.5 font-body text-xs font-semibold text-white hover:bg-navy/90"
                      >
                        [Demo] Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectingSlot(doc.slotId)}
                        className="rounded-full border border-destructive/30 px-3.5 py-1.5 font-body text-xs font-semibold text-destructive hover:bg-destructive-soft"
                      >
                        [Demo] Reject
                      </button>
                    </>
                  )}
                </div>

                {rejectingSlot === doc.slotId && (
                  <div className="mt-3 flex flex-col gap-2">
                    <input
                      type="text"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Fictional rejection reason for this demo"
                      className="rounded-lg border border-navy/10 px-3 py-2 font-body text-sm text-navy focus:border-navy/30 focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <button type="button" onClick={() => submitRejection(doc.slotId)} className="rounded-full bg-destructive px-3.5 py-1.5 font-body text-xs font-semibold text-white hover:bg-destructive-hover">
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
        <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Formal Verification Level</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {formalLevel === "unverified" && (
            <Button type="button" variant="outline" size="sm" disabled={!eligibleForVerified} onClick={() => onGrantLevel("verified")}>
              [Demo] Grant Verified
            </Button>
          )}
          {formalLevel === "verified" && (
            <Button type="button" variant="outline" size="sm" onClick={() => onGrantLevel("trusted")}>
              [Demo] Grant Trusted
            </Button>
          )}
          {formalLevel === "trusted" && <p className="font-body text-sm text-text-grey">Already at the highest tier.</p>}
        </div>
        {formalLevel === "unverified" && !eligibleForVerified && (
          <p className="mt-2 font-body text-xs text-text-grey">Both required documents must be Approved first.</p>
        )}
      </div>
    </div>
  );
}
