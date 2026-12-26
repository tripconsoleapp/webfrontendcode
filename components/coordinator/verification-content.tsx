"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, GraduationCap, ShieldCheck, UserCog } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CoordinatorShell } from "@/components/layout/coordinator/coordinator-shell";
import { useCoordinatorOnboardingState } from "@/lib/use-coordinator-onboarding-state";
import {
  CoordinatorOnboardingState,
  sendCoordinatorInboxRequest,
  setCoordinatorVerificationLevel,
  COORDINATOR_LADDER_STEPS,
  COORDINATOR_LADDER_INDEX,
} from "@/lib/coordinator-onboarding";
import {
  VerificationRequirementRecord,
  LEVEL1_SLOTS,
  LEVEL2_SLOTS,
  getVerificationRecords,
  submitFileRequirement,
  submitFormRequirement,
  simulateReviewOutcome,
  getLevel1Progress,
  isLevel2DocumentValid,
  isLevel2DocumentExpired,
  getAssignmentEligibility,
} from "@/lib/coordinator-verification-mock";
import { FileRequirementCard } from "@/components/coordinator/verification/file-requirement-card";
import { FormRequirementCard, FormField } from "@/components/coordinator/verification/form-requirement-card";
import { LevelProgressCard } from "@/components/coordinator/verification/level-progress-card";
import { AdminSimulationPanel } from "@/components/coordinator/verification/admin-simulation-panel";
import { StatusUpdateBanner } from "@/components/operator/status-update-banner";
import { VerificationLadder } from "@/components/shared/verification-ladder";

const LEVEL_LABEL: Record<string, string> = {
  unverified: "Unverified",
  basic_verified: "Basic Verified",
  fully_verified: "Fully Verified",
};

const LEVEL_BADGE_CLASS: Record<string, string> = {
  unverified: "bg-navy/10 text-navy",
  basic_verified: "bg-mint/40 text-navy",
  fully_verified: "bg-orange/15 text-orange",
};

const PHONE_RE = /^[6-9]\d{9}$/;

const EMERGENCY_CONTACT_FIELDS: FormField[] = [
  { key: "name", label: "Contact Name", placeholder: "Full name", validate: (v) => (v.trim() ? undefined : "Contact name is required.") },
  { key: "relationship", label: "Relationship", placeholder: "E.g. Spouse, Parent, Sibling", validate: (v) => (v.trim() ? undefined : "Relationship is required.") },
  {
    key: "phone",
    label: "Contact Phone Number",
    placeholder: "98765 43210",
    inputMode: "numeric",
    validate: (v) => {
      if (!v.trim()) return "Contact phone number is required.";
      if (!PHONE_RE.test(v.replace(/\D/g, ""))) return "Enter a valid 10-digit mobile number.";
      return undefined;
    },
  },
];

const PAYOUT_FIELDS: FormField[] = [
  { key: "holder", label: "Account Holder Name", placeholder: "As per bank records", validate: (v) => (v.trim() ? undefined : "Account holder name is required.") },
  {
    key: "identifier",
    label: "Account Number or UPI ID",
    placeholder: "e.g. 1234567890 or name@bank",
    validate: (v) => {
      const trimmed = v.trim();
      if (!trimmed) return "Account number or UPI ID is required.";
      const isUpi = trimmed.includes("@");
      if (isUpi) return trimmed.length >= 5 ? undefined : "Enter a valid UPI ID.";
      return /^\d{6,}$/.test(trimmed) ? undefined : "Enter a valid account number or UPI ID.";
    },
  },
];

/**
 * Full Phase 11 Verification Status page — replaces Phase 10's simpler
 * display-only version. Shell/navigation (CoordinatorShell) is unchanged
 * from Phase 10; this is the content Phase 10 explicitly deferred.
 */
export function VerificationContent() {
  const { state: onboardingState, loaded } = useCoordinatorOnboardingState();
  const searchParams = useSearchParams();
  // Same explicit, undocumented-in-UI gate as Operator's verification
  // module (components/operator/verification-content.tsx) — never shown
  // or hinted at anywhere in the normal Coordinator workflow.
  const adminSimEnabled = searchParams.get("adminSim") === "1";

  const [record, setRecord] = useState<CoordinatorOnboardingState | null>(null);
  const [requirements, setRequirements] = useState<VerificationRequirementRecord[] | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (loaded && onboardingState) {
      setRecord(onboardingState);
      setRequirements(getVerificationRecords());
    }
  }, [loaded, onboardingState]);

  if (!loaded) {
    return <div className="mx-auto mt-24 h-64 w-full max-w-5xl animate-pulse rounded-2xl bg-navy/[0.04]" />;
  }

  if (!onboardingState || onboardingState.step !== "complete") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
          <UserCog size={26} />
        </span>
        <h1 className="font-heading text-2xl font-semibold text-navy">No Field Coordinator account found</h1>
        <p className="max-w-sm font-body text-base text-text-grey">
          Complete Field Coordinator onboarding first to see your verification status.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Field Coordinator Onboarding
        </Link>
      </div>
    );
  }

  if (!record || requirements === null) {
    return (
      <CoordinatorShell title="Verification Status" coordinatorName={onboardingState.personal.fullName}>
        <div className="h-64 animate-pulse rounded-2xl bg-navy/[0.04]" />
      </CoordinatorShell>
    );
  }

  const level = record.verificationStatus;
  const level1Progress = getLevel1Progress(requirements);
  const bySlot = new Map(requirements.map((r) => [r.slotId, r]));
  const pccRecord = bySlot.get("pcc");
  const refRecord = bySlot.get("institutional-reference");
  const pccValid = isLevel2DocumentValid(pccRecord);
  const refValid = isLevel2DocumentValid(refRecord);
  const level2Satisfied = pccValid || refValid;
  const eligibility = getAssignmentEligibility(level, requirements);

  function handleFileSubmit(slotId: string, category: (typeof LEVEL1_SLOTS)[number]["category"], file: { fileName: string; fileType: string; fileSizeBytes: number; expiryDate?: string }) {
    const next = submitFileRequirement({ slotId, category, ...file });
    sendCoordinatorInboxRequest();
    setRequirements(next);
    const slot = [...LEVEL1_SLOTS, ...LEVEL2_SLOTS].find((s) => s.id === slotId);
    setSuccessMessage(`${slot?.name ?? "Document"} submitted. It's now awaiting review.`);
  }

  function handleFormSubmit(slotId: string, category: (typeof LEVEL1_SLOTS)[number]["category"]) {
    const next = submitFormRequirement(slotId, category);
    sendCoordinatorInboxRequest();
    setRequirements(next);
    const slot = LEVEL1_SLOTS.find((s) => s.id === slotId);
    setSuccessMessage(`${slot?.name ?? "Details"} submitted. They're now awaiting review.`);
  }

  function handleAdvanceRequirement(slotId: string, next: "under_review" | "approved" | "rejected", reason?: string) {
    const updated = simulateReviewOutcome(slotId, next, reason);
    setRequirements(updated);
  }

  function handleGrantLevel(nextLevel: "basic_verified" | "fully_verified") {
    const updated = setCoordinatorVerificationLevel(nextLevel);
    if (updated) setRecord(updated);
  }

  return (
    <CoordinatorShell title="Verification Status" coordinatorName={record.personal.fullName}>
      <div className="flex flex-col gap-6 pb-10">
        <div>
          <h2 className="font-heading text-2xl font-bold text-navy">Verification Status</h2>
          <p className="mt-1 font-body text-sm text-text-grey">
            Your verification level is set by TripConsole admin review — it can&rsquo;t be changed from this page.
          </p>
        </div>

        <StatusUpdateBanner message={successMessage} onDismiss={() => setSuccessMessage(null)} />

        <VerificationLadder steps={COORDINATOR_LADDER_STEPS} currentIndex={COORDINATOR_LADDER_INDEX[level]} variant="field" />

        <div className="rounded-2xl border border-navy/10 bg-white p-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={18} className="text-navy/50" />
            <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Current Verification Level</p>
          </div>
          <span className={`mt-3 inline-flex w-fit items-center rounded-full px-3.5 py-1.5 font-body text-base font-semibold ${LEVEL_BADGE_CLASS[level]}`}>
            {LEVEL_LABEL[level]}
          </span>
          <p className="mt-3 max-w-xl font-body text-sm text-text-grey">
            {level === "unverified" && "You cannot accept assignments yet. Complete all Level 1 requirements below and an admin will review them."}
            {level === "basic_verified" && "You may accept ordinary assignments. School-trip assignments require Level 2 — submit a valid PCC or Institutional Reference Letter below."}
            {level === "fully_verified" && "You're verified for both ordinary and school-trip assignments, as long as your Level 2 document stays valid."}
          </p>
        </div>

        <div className="rounded-2xl border border-navy/10 bg-white p-6">
          <div className="flex items-center gap-2.5">
            <GraduationCap size={18} className="text-navy/50" />
            <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">School-Trip Eligibility</p>
          </div>
          <p className="mt-3 font-heading text-lg font-bold text-navy">{eligibility.canAcceptSchoolTripAssignments ? "Eligible" : "Not Eligible"}</p>
          <p className="mt-1 font-body text-sm text-text-grey">
            {eligibility.schoolTripBlockedReason === "unverified" && "You must complete verification before school-trip eligibility can be considered."}
            {eligibility.schoolTripBlockedReason === "level1_only" && "School-trip assignments require Level 2 — Basic Verified alone isn't enough."}
            {eligibility.schoolTripBlockedReason === "level2_document_expired" && "Your Level 2 document has expired or hasn't been approved yet — submit and get a valid replacement approved to restore eligibility."}
            {!eligibility.schoolTripBlockedReason && "Your approved, unexpired Level 2 document keeps you eligible for school-trip assignments."}
          </p>
        </div>

        {/* Level 1 */}
        <div>
          <h3 className="mb-1 font-heading text-lg font-semibold text-navy">Level 1 — Basic Verified Requirements</h3>
          <p className="mb-3 font-body text-sm text-text-grey">All 4 requirements must be individually approved to reach Basic Verified.</p>
          <LevelProgressCard title="Level 1 Progress" progress={level1Progress} />
          <div className="mt-4 flex flex-col gap-4">
            <FileRequirementCard
              slot={LEVEL1_SLOTS[0]}
              record={bySlot.get(LEVEL1_SLOTS[0].id)}
              onSubmit={(file) => handleFileSubmit(LEVEL1_SLOTS[0].id, LEVEL1_SLOTS[0].category, file)}
            />
            <FileRequirementCard
              slot={LEVEL1_SLOTS[1]}
              record={bySlot.get(LEVEL1_SLOTS[1].id)}
              onSubmit={(file) => handleFileSubmit(LEVEL1_SLOTS[1].id, LEVEL1_SLOTS[1].category, file)}
            />
            <FormRequirementCard
              slot={LEVEL1_SLOTS[2]}
              record={bySlot.get(LEVEL1_SLOTS[2].id)}
              fields={EMERGENCY_CONTACT_FIELDS}
              onSubmit={() => handleFormSubmit(LEVEL1_SLOTS[2].id, LEVEL1_SLOTS[2].category)}
            />
            <FormRequirementCard
              slot={LEVEL1_SLOTS[3]}
              record={bySlot.get(LEVEL1_SLOTS[3].id)}
              fields={PAYOUT_FIELDS}
              onSubmit={() => handleFormSubmit(LEVEL1_SLOTS[3].id, LEVEL1_SLOTS[3].category)}
            />
          </div>
        </div>

        {/* Level 2 */}
        <div>
          <h3 className="mb-1 font-heading text-lg font-semibold text-navy">Level 2 — Fully Verified Requirements</h3>
          <p className="mb-3 font-body text-sm text-text-grey">
            Submit <strong>either</strong> a Police Clearance Certificate <strong>or</strong> an Institutional Reference
            Letter — both are never required at once. Required for school-trip assignments.
          </p>
          <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3">
            {level2Satisfied ? <CheckCircle2 size={16} className="shrink-0 text-navy" /> : <ShieldCheck size={16} className="shrink-0 text-navy/40" />}
            <p className="font-body text-sm text-navy">
              {level2Satisfied
                ? `Level 2 requirement satisfied via your ${pccValid ? "PCC" : "Institutional Reference Letter"}.`
                : "Level 2 requirement not yet satisfied."}
            </p>
          </div>
          <div className="flex flex-col gap-4">
            <FileRequirementCard
              slot={LEVEL2_SLOTS[0]}
              record={bySlot.get(LEVEL2_SLOTS[0].id)}
              onSubmit={(file) => handleFileSubmit(LEVEL2_SLOTS[0].id, LEVEL2_SLOTS[0].category, file)}
            />
            {isLevel2DocumentExpired(pccRecord) && (
              <p className="-mt-2 font-body text-xs text-destructive">This PCC has expired and no longer satisfies Level 2.</p>
            )}
            <FileRequirementCard
              slot={LEVEL2_SLOTS[1]}
              record={bySlot.get(LEVEL2_SLOTS[1].id)}
              onSubmit={(file) => handleFileSubmit(LEVEL2_SLOTS[1].id, LEVEL2_SLOTS[1].category, file)}
            />
            {isLevel2DocumentExpired(refRecord) && (
              <p className="-mt-2 font-body text-xs text-destructive">This reference letter has expired and no longer satisfies Level 2.</p>
            )}
          </div>
        </div>

        {adminSimEnabled && (
          <AdminSimulationPanel
            records={requirements}
            verificationLevel={level}
            onAdvanceRequirement={handleAdvanceRequirement}
            onGrantLevel={handleGrantLevel}
          />
        )}
      </div>
    </CoordinatorShell>
  );
}
