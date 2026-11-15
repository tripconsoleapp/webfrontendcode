"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { UserCog } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { OperatorShell } from "@/components/layout/operator/operator-shell";
import { useOperatorOnboardingState } from "@/lib/use-operator-onboarding-state";
import { OperatorOnboardingState, getFormalVerificationLevel, setFormalVerificationLevel } from "@/lib/operator-onboarding";
import {
  VerificationDocument,
  RequiredDocumentSlot,
  REQUIRED_DOCUMENT_SLOTS,
  DOCUMENT_STATUS_LABEL,
  getVerificationDocuments,
  submitDocument,
  simulateReviewOutcome,
  getVerificationProgress,
} from "@/lib/operator-verification-mock";
import { VerificationCards } from "@/components/operator/verification-cards";
import { VerificationLevelCard } from "@/components/operator/verification/verification-level-card";
import { VerificationProgressCard } from "@/components/operator/verification/verification-progress-card";
import { DocumentUploadCard } from "@/components/operator/verification/document-upload-card";
import { AdminSimulationPanel } from "@/components/operator/verification/admin-simulation-panel";
import { StatusUpdateBanner } from "@/components/operator/status-update-banner";

export function VerificationContent() {
  const { state: onboardingState, loaded } = useOperatorOnboardingState();
  const searchParams = useSearchParams();
  const demo = searchParams.get("demo") === "1";
  // Phase 8: a SEPARATE, deliberately undocumented-in-UI flag from
  // `?demo=1` (which only seeds ordinary sample data every tester already
  // uses). Normal Operator navigation — even with sample data seeded —
  // never renders the Admin Simulation panel; it only appears when this
  // exact flag is present, which nothing in the product's own UI ever
  // links to or hints at. See components/operator/verification/admin-simulation-panel.tsx's
  // header comment for the full rationale.
  const adminSimEnabled = searchParams.get("adminSim") === "1";

  const [record, setRecord] = useState<OperatorOnboardingState | null>(null);
  const [documents, setDocuments] = useState<VerificationDocument[] | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (loaded && onboardingState) {
      setRecord(onboardingState);
      setDocuments(getVerificationDocuments(demo));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, onboardingState, demo]);

  if (!loaded) {
    return <div className="mx-auto mt-24 h-64 w-full max-w-5xl animate-pulse rounded-2xl bg-navy/[0.04]" />;
  }

  if (!onboardingState) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
          <UserCog size={26} />
        </span>
        <h1 className="font-heading text-2xl font-semibold text-navy">No Operator account found</h1>
        <p className="max-w-sm font-body text-base text-text-grey">
          Complete Operator onboarding first to start business verification.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Operator Onboarding
        </Link>
      </div>
    );
  }

  if (!record || documents === null) {
    return (
      <OperatorShell title="Verification" businessName={onboardingState.business.businessName}>
        <div className="h-64 animate-pulse rounded-2xl bg-navy/[0.04]" />
      </OperatorShell>
    );
  }

  const formalLevel = getFormalVerificationLevel(record);
  const progress = getVerificationProgress(documents);

  function handleSubmitDocument(slot: RequiredDocumentSlot, file: { fileName: string; fileType: string; fileSizeBytes: number }) {
    const next = submitDocument({ slotId: slot.id, category: slot.category, documentName: slot.name, ...file });
    setDocuments(next);
    setSuccessMessage(`${slot.name} submitted. It's now awaiting review.`);
  }

  function handleAdvanceDocument(slotId: string, next: "under_review" | "approved" | "rejected", reason?: string) {
    const updated = simulateReviewOutcome(slotId, next, reason);
    setDocuments(updated);
  }

  function handleGrantLevel(level: "verified" | "trusted") {
    const updated = setFormalVerificationLevel(level);
    if (updated) setRecord(updated);
  }

  const bySlot = new Map(documents.map((d) => [d.slotId, d]));

  return (
    <OperatorShell title="Verification" businessName={record.business.businessName}>
      <div className="flex flex-col gap-6 pb-10">
        <div>
          <h2 className="font-heading text-2xl font-bold text-navy">Business Verification</h2>
          <p className="mt-1 font-body text-sm text-text-grey">
            Submit documents to verify your business. Review status and verification level are tracked separately below.
          </p>
        </div>

        <StatusUpdateBanner message={successMessage} onDismiss={() => setSuccessMessage(null)} />

        <div>
          <h3 className="mb-3 font-heading text-lg font-semibold text-navy">Verification Overview</h3>
          <VerificationCards reviewStatus={record.verificationStatus} formalLevel={formalLevel} />
        </div>

        <VerificationLevelCard formalLevel={formalLevel} documents={documents} />

        <VerificationProgressCard progress={progress} />

        <div>
          <h3 className="mb-1 font-heading text-lg font-semibold text-navy">Documents</h3>
          <p className="mb-3 font-body text-sm text-text-grey">
            Each document shows its required/submitted/review status in one place.{" "}
            <span className="font-medium text-navy">Statuses:</span> {Object.values(DOCUMENT_STATUS_LABEL).join(" · ")}
          </p>
          <div className="flex flex-col gap-4">
            {REQUIRED_DOCUMENT_SLOTS.map((slot) => (
              <DocumentUploadCard
                key={slot.id}
                slot={slot}
                document={bySlot.get(slot.id)}
                onSubmit={(file) => handleSubmitDocument(slot, file)}
              />
            ))}
          </div>
        </div>

        {adminSimEnabled && (
          <AdminSimulationPanel documents={documents} formalLevel={formalLevel} onAdvanceDocument={handleAdvanceDocument} onGrantLevel={handleGrantLevel} />
        )}

        {!demo && documents.length === 0 && (
          <p className="font-body text-xs text-text-grey">
            Add <code className="rounded bg-navy/5 px-1 py-0.5">?demo=1</code> to the URL to preview this page with example
            submitted documents.
          </p>
        )}
      </div>
    </OperatorShell>
  );
}
