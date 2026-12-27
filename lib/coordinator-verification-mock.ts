"use client";

import { getInboxRequest } from "./demo-inbox";

/**
 * Field Coordinator verification — Phase 11. Same sessionStorage-backed,
 * "frontend-only mock, swap later" convention as every other domain
 * module in this app (lib/operator-verification-mock.ts,
 * lib/operator-listings-mock.ts, …), with its OWN storage key, separate
 * from Operator's document-verification module and from
 * `tripconsole:coordinator-onboarding` (Phase 9/10's own record, never
 * touched or overwritten by anything in this file).
 *
 * This is NOT a copy of lib/operator-verification-mock.ts's model —
 * Operator has 3 document slots across 3 categories feeding one
 * Unverified/Verified/Trusted ladder; Coordinator has a genuinely
 * different shape: 4 Level-1 requirements (2 file uploads + 2 form-only
 * requirements with no file at all) and 2 alternative Level-2 documents
 * (either one satisfies the level, both are never required at once), with
 * Level-2 documents additionally expiry-dated. Only the *UI* upload-card
 * pattern (file picker, confirm-before-submit, status badges) is reused
 * from the Operator module; the data model below is built for what
 * Coordinator actually needs.
 *
 * CRITICAL — sensitive data handling:
 * - File-based requirements (Government ID, Selfie, PCC, Institutional
 *   Reference) persist ONLY name/type/size/date metadata derived from a
 *   browser File object, exactly like lib/operator-verification-mock.ts —
 *   the file's actual bytes are never read, base64-encoded, or stored.
 * - Form-based requirements (Emergency Contact, Bank/UPI) persist NO
 *   entered value at all, masked or otherwise — see
 *   components/coordinator/verification/form-requirement-card.tsx, the
 *   only place those values ever exist (in local component state,
 *   discarded the instant the form submits). `submitFormRequirement`
 *   below doesn't even accept the entered values as parameters — there is
 *   nothing for it to leak.
 *
 * TODO(backend): once a real Coordinator verification endpoint exists,
 * this module (and the file-reading boundary in the upload card) is what
 * would be replaced with real upload/verification calls.
 */

export type CoordinatorVerificationLevel = "unverified" | "basic_verified" | "fully_verified";

export type RequirementCategory =
  | "government_id"
  | "selfie"
  | "emergency_contact"
  | "payout_details"
  | "pcc"
  | "institutional_reference";

export type RequirementKind = "file" | "form";

export interface RequirementSlot {
  id: string;
  category: RequirementCategory;
  level: 1 | 2;
  kind: RequirementKind;
  name: string;
  description: string;
  /** Only Level-2 documents (PCC / Institutional Reference Letter) ever
   *  require an expiry date — Task 3/5. */
  requiresExpiry?: boolean;
}

export const LEVEL1_SLOTS: RequirementSlot[] = [
  {
    id: "government-id",
    category: "government_id",
    level: 1,
    kind: "file",
    name: "Government-Issued Identity Document",
    description: "A government-issued photo ID confirming your identity.",
  },
  {
    id: "selfie-verification",
    category: "selfie",
    level: 1,
    kind: "file",
    name: "Selfie Verification (Demo Simulation)",
    description: "A photo for identity matching. This demo simulates the check — no real liveness or face verification occurs.",
  },
  {
    id: "emergency-contact",
    category: "emergency_contact",
    level: 1,
    kind: "form",
    name: "Emergency Contact Information",
    description: "A contact TripConsole can reach if needed during an assignment.",
  },
  {
    id: "payout-details",
    category: "payout_details",
    level: 1,
    kind: "form",
    name: "Bank Account / UPI Details",
    description: "How you'd be paid for completed assignments.",
  },
];

export const LEVEL2_SLOTS: RequirementSlot[] = [
  {
    id: "pcc",
    category: "pcc",
    level: 2,
    kind: "file",
    name: "Police Clearance Certificate (PCC)",
    description: "A valid PCC with a recorded expiry date.",
    requiresExpiry: true,
  },
  {
    id: "institutional-reference",
    category: "institutional_reference",
    level: 2,
    kind: "file",
    name: "Institutional Reference Letter",
    description: "A reference letter from a recognized institution, with a recorded expiry date. Either this or a PCC satisfies Level 2 — both are never required at once.",
    requiresExpiry: true,
  },
];

export const ALL_SLOTS: RequirementSlot[] = [...LEVEL1_SLOTS, ...LEVEL2_SLOTS];

export type DocumentReviewStatus = "not_submitted" | "submitted" | "under_review" | "approved" | "rejected";

export const REVIEW_STATUS_LABEL: Record<DocumentReviewStatus, string> = {
  not_submitted: "Not Submitted",
  submitted: "Submitted",
  under_review: "Under Review",
  approved: "Approved",
  rejected: "Rejected",
};

export const REVIEW_STATUS_BADGE_CLASS: Record<DocumentReviewStatus, string> = {
  not_submitted: "bg-navy/10 text-navy/60",
  submitted: "bg-orange/10 text-orange",
  under_review: "bg-orange/10 text-orange",
  approved: "bg-mint/40 text-navy",
  rejected: "bg-destructive-soft text-destructive",
};

export interface VerificationRequirementRecord {
  slotId: string;
  category: RequirementCategory;
  status: DocumentReviewStatus;
  /** File-based requirements only — metadata derived from a File object,
   *  never its contents. */
  fileName?: string;
  fileType?: string;
  fileSizeBytes?: number;
  /** Form-based requirements only — a fixed, non-identifying placeholder
   *  string (e.g. "Details provided"), never the entered values. */
  formSummary?: string;
  submittedAt: string;
  rejectionReason?: string;
  /** Level-2 documents only — validated to be a future date at submission
   *  time; whether it's STILL valid is re-checked live against "today"
   *  wherever eligibility is computed (see isLevel2DocumentValid below),
   *  not baked in at submission time. */
  expiryDate?: string;
}

const STORAGE_KEY = "tripconsole:coordinator-verification";

function isValidRecords(value: unknown): value is VerificationRequirementRecord[] {
  return Array.isArray(value) && value.every((r) => typeof r === "object" && r !== null && typeof (r as Record<string, unknown>).slotId === "string");
}

function readRecords(): VerificationRequirementRecord[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidRecords(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeRecords(records: VerificationRequirementRecord[]) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // sessionStorage unavailable — submissions just won't survive a
    // reload; in-memory state for this render still works.
  }
}

/** No seed/demo data here — unlike Operator's module, nothing in this
 *  phase asks for sample submitted documents, and a genuinely new
 *  Coordinator should show every requirement as "Not Submitted". */
export function getVerificationRecords(): VerificationRequirementRecord[] {
  return applyAdminDecisions(readRecords() ?? []);
}

/** The key the demo inbox uses for one submitted copy of a requirement. */
export function inboxCopyKey(record: VerificationRequirementRecord) {
  return `${record.submittedAt}:${record.fileName ?? "form"}`;
}

/** Applies the Admin Panel's decisions (lib/demo-inbox.ts) to
 *  requirements still waiting for review. */
function applyAdminDecisions(records: VerificationRequirementRecord[]): VerificationRequirementRecord[] {
  const request = getInboxRequest("coordinator");
  if (!request) return records;
  let changed = false;
  const next = records.map((r) => {
    if (r.status !== "submitted" && r.status !== "under_review") return r;
    const decided = request.documents.find((d) => d.key === r.slotId && d.submittedAt === inboxCopyKey(r));
    if (!decided || (decided.status !== "approved" && decided.status !== "rejected")) return r;
    changed = true;
    return { ...r, status: decided.status, rejectionReason: decided.status === "rejected" ? decided.reason : undefined };
  });
  if (changed) writeRecords(next);
  return next;
}

export function submitFileRequirement(input: {
  slotId: string;
  category: RequirementCategory;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  expiryDate?: string;
}): VerificationRequirementRecord[] {
  const current = getVerificationRecords();
  const withoutSlot = current.filter((r) => r.slotId !== input.slotId);
  const record: VerificationRequirementRecord = {
    slotId: input.slotId,
    category: input.category,
    status: "submitted",
    fileName: input.fileName,
    fileType: input.fileType,
    fileSizeBytes: input.fileSizeBytes,
    expiryDate: input.expiryDate,
    submittedAt: new Date().toISOString().slice(0, 10),
  };
  const next = [...withoutSlot, record];
  writeRecords(next);
  return next;
}

/** Takes no sensitive payload by design — see this module's header
 *  comment. The caller (form-requirement-card.tsx) has already discarded
 *  whatever the Coordinator typed by the time this runs. */
export function submitFormRequirement(slotId: string, category: RequirementCategory): VerificationRequirementRecord[] {
  const current = getVerificationRecords();
  const withoutSlot = current.filter((r) => r.slotId !== slotId);
  const record: VerificationRequirementRecord = {
    slotId,
    category,
    status: "submitted",
    formSummary: "Details provided (demo only — not stored).",
    submittedAt: new Date().toISOString().slice(0, 10),
  };
  const next = [...withoutSlot, record];
  writeRecords(next);
  return next;
}

/** Demo-simulation only — called exclusively from the isolated,
 *  explicitly-gated "Simulate Admin Review" panel, never from the
 *  Coordinator's own submission flow. Mirrors
 *  lib/operator-verification-mock.ts#simulateReviewOutcome. */
export function simulateReviewOutcome(
  slotId: string,
  next: "under_review" | "approved" | "rejected",
  rejectionReason?: string
): VerificationRequirementRecord[] {
  const current = getVerificationRecords();
  const updated = current.map((r) =>
    r.slotId === slotId ? { ...r, status: next, rejectionReason: next === "rejected" ? rejectionReason || r.rejectionReason : undefined } : r
  );
  writeRecords(updated);
  return updated;
}

function todayAtMidnight(today: Date): number {
  return new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
}

/** A Level-2 document is only "valid" if it's approved AND its expiry
 *  date hasn't passed as of `today` — re-checked live every time this is
 *  called, not decided once at approval time (Task 5/8: "Expired PCC/
 *  reference documents cannot satisfy Level 2" / "school-trip eligibility
 *  is revoked until a valid replacement is approved"). */
export function isLevel2DocumentValid(record: VerificationRequirementRecord | undefined, today: Date = new Date()): boolean {
  if (!record || record.status !== "approved" || !record.expiryDate) return false;
  return new Date(`${record.expiryDate}T00:00:00`).getTime() >= todayAtMidnight(today);
}

export function isLevel2DocumentExpired(record: VerificationRequirementRecord | undefined, today: Date = new Date()): boolean {
  if (!record || !record.expiryDate) return false;
  return new Date(`${record.expiryDate}T00:00:00`).getTime() < todayAtMidnight(today);
}

export interface LevelProgress {
  total: number;
  approved: number;
  rejected: number;
  pending: number;
  remaining: number;
  percent: number;
}

/** Every count is derived live from `records` — nothing hardcoded. */
export function getLevel1Progress(records: VerificationRequirementRecord[]): LevelProgress {
  const bySlot = new Map(records.map((r) => [r.slotId, r]));
  let approved = 0;
  let rejected = 0;
  let pending = 0;
  let remaining = 0;
  for (const slot of LEVEL1_SLOTS) {
    const r = bySlot.get(slot.id);
    if (!r || r.status === "not_submitted") remaining++;
    else if (r.status === "approved") approved++;
    else if (r.status === "rejected") rejected++;
    else pending++;
  }
  const total = LEVEL1_SLOTS.length;
  return { total, approved, rejected, pending, remaining, percent: total === 0 ? 0 : Math.round((approved / total) * 100) };
}

/** Level 1 is complete only once ALL 4 requirements are individually
 *  approved — Task 5: "Level 1 must not become approved until all its
 *  requirements have been explicitly approved... through the appropriate
 *  simulated review process." */
export function isLevel1Complete(records: VerificationRequirementRecord[]): boolean {
  const progress = getLevel1Progress(records);
  return progress.total > 0 && progress.approved === progress.total;
}

/** Returns the currently-valid (approved + unexpired) Level-2 record, if
 *  either the PCC or the Institutional Reference Letter qualifies —
 *  "either satisfies Level 2, never both required at once". */
export function getValidLevel2Record(records: VerificationRequirementRecord[], today: Date = new Date()): VerificationRequirementRecord | undefined {
  const bySlot = new Map(records.map((r) => [r.slotId, r]));
  for (const slot of LEVEL2_SLOTS) {
    const r = bySlot.get(slot.id);
    if (isLevel2DocumentValid(r, today)) return r;
  }
  return undefined;
}

export function isLevel2Complete(records: VerificationRequirementRecord[], today: Date = new Date()): boolean {
  return getValidLevel2Record(records, today) !== undefined;
}

/**
 * Centralized derived eligibility — Task 8: the one place any future
 * assignment feature would check "can this Coordinator accept this kind
 * of assignment", rather than every future component re-deriving the
 * same rule from `verificationLevel` + document records itself.
 *
 * Deliberately re-derives school-trip eligibility from LIVE document
 * validity every call (not just the sticky admin-granted level) — an
 * admin-granted "Fully Verified" level never silently auto-downgrades
 * itself, but the actual permission to accept a school trip is revoked
 * the moment its qualifying Level-2 document expires, until a valid
 * replacement is approved.
 */
export interface AssignmentEligibility {
  canAcceptOrdinaryAssignments: boolean;
  canAcceptSchoolTripAssignments: boolean;
  schoolTripBlockedReason?: "unverified" | "level1_only" | "level2_document_expired";
}

export function getAssignmentEligibility(
  verificationLevel: CoordinatorVerificationLevel,
  records: VerificationRequirementRecord[],
  today: Date = new Date()
): AssignmentEligibility {
  if (verificationLevel === "unverified") {
    return { canAcceptOrdinaryAssignments: false, canAcceptSchoolTripAssignments: false, schoolTripBlockedReason: "unverified" };
  }
  if (verificationLevel === "basic_verified") {
    return { canAcceptOrdinaryAssignments: true, canAcceptSchoolTripAssignments: false, schoolTripBlockedReason: "level1_only" };
  }
  // "fully_verified" — still re-checks live document validity.
  const level2Valid = isLevel2Complete(records, today);
  return {
    canAcceptOrdinaryAssignments: true,
    canAcceptSchoolTripAssignments: level2Valid,
    schoolTripBlockedReason: level2Valid ? undefined : "level2_document_expired",
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
