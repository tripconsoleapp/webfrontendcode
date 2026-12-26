"use client";

import { getInboxRequest, submitInboxRequest } from "./demo-inbox";
import { BUSINESS_TYPE_OPTIONS, getOperatorOnboarding } from "./operator-onboarding";

/**
 * Operator document verification — Phase 7. Same "frontend-only mock"
 * convention as every other Operator data module (lib/operator-listings-mock.ts,
 * lib/operator-bookings-mock.ts): one persisted array plus small getter/
 * mutator functions, sessionStorage-backed, seed-once-then-persist for
 * `?demo=1`.
 *
 * CRITICAL — this stores METADATA ONLY, never file contents:
 * `submitDocument` below takes name/type/size derived from a browser
 * `File` object and writes exactly those three primitives plus a
 * timestamp — the `File`/its bytes are never read, never base64-encoded,
 * and never passed to sessionStorage. See
 * components/operator/verification/document-upload-card.tsx, the only
 * place a real `File` object ever exists in this feature, for where that
 * boundary is enforced. Nothing here is a real government verification
 * check or a real upload to any server or authority.
 *
 * TODO(backend): once a real document-upload endpoint exists, this module
 * (and the one place a File is read) is what would be replaced with real
 * multipart upload calls — every component reading from here keeps
 * working unchanged.
 */

export type VerificationDocumentCategory = "business_identity" | "business_contact" | "additional";

export const DOCUMENT_CATEGORY_LABEL: Record<VerificationDocumentCategory, string> = {
  business_identity: "Business Identity",
  business_contact: "Business Contact",
  additional: "Additional Verification",
};

export interface RequiredDocumentSlot {
  id: string;
  category: VerificationDocumentCategory;
  name: string;
  description: string;
  /** Only the identity and address-proof slots are required to reach
   *  Verified — "additional" is explicitly optional supporting material,
   *  never counted toward progress (Task 7: required-document counts only). */
  required: boolean;
}

/** Deliberately generic, category-level document names ("a government-
 *  issued identity/registration document", "a business address proof")
 *  rather than naming specific real documents (GST certificate, PAN,
 *  Aadhaar, trade license, …) — nothing elsewhere in this project's spec
 *  mandates a specific government document, and inventing one here would
 *  assert a legal requirement nobody actually specified. */
export const REQUIRED_DOCUMENT_SLOTS: RequiredDocumentSlot[] = [
  {
    id: "business-identity-doc",
    category: "business_identity",
    name: "Business Identity / Registration Document",
    description: "A government-issued document confirming your business's legal identity or registration.",
    required: true,
  },
  {
    id: "business-address-proof",
    category: "business_contact",
    name: "Business Address Proof",
    description: "A document confirming your registered business address (e.g. a utility bill or lease agreement).",
    required: true,
  },
  {
    id: "additional-supporting-doc",
    category: "additional",
    name: "Additional Supporting Document",
    description: "Any other document that supports your verification. Optional.",
    required: false,
  },
];

export type DocumentReviewStatus = "not_submitted" | "submitted" | "under_review" | "approved" | "rejected";

export const DOCUMENT_STATUS_LABEL: Record<DocumentReviewStatus, string> = {
  not_submitted: "Not Submitted",
  submitted: "Submitted",
  under_review: "Under Review",
  approved: "Approved",
  rejected: "Rejected",
};

export const DOCUMENT_STATUS_BADGE_CLASS: Record<DocumentReviewStatus, string> = {
  not_submitted: "bg-navy/10 text-navy/60",
  submitted: "bg-orange/10 text-orange",
  under_review: "bg-orange/10 text-orange",
  approved: "bg-mint/40 text-navy",
  rejected: "bg-destructive-soft text-destructive",
};

export interface VerificationDocument {
  slotId: string;
  category: VerificationDocumentCategory;
  documentName: string;
  /** Metadata derived from the selected File at submit time — never the
   *  file's actual bytes/contents. */
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  submittedAt: string;
  status: DocumentReviewStatus;
  /** Only ever set when status is "rejected". */
  rejectionReason?: string;
  /** Optional — this demo's own upload flow never collects it; only
   *  present on seeded sample rows, to demonstrate the display field. */
  expiryDate?: string;
  /** "demo" = seeded sample row; "operator" = a real selection submitted
   *  through this session's own upload flow. Same convention as
   *  OperatorListing.source/OperatorBooking.source. */
  source: "demo" | "operator";
}

/** One approved + one rejected sample, covering both terminal review
 *  outcomes and the Resubmit flow without ever auto-granting a formal
 *  verification level — see this module's header comment and
 *  lib/operator-onboarding.ts#getFormalVerificationLevel: that stays
 *  "unverified" regardless of these seed rows unless the isolated
 *  simulate-admin control is used separately. */
const SEED_DOCUMENTS: VerificationDocument[] = [
  {
    slotId: "business-identity-doc",
    category: "business_identity",
    documentName: "Business Identity / Registration Document",
    fileName: "business-registration-certificate.pdf",
    fileType: "application/pdf",
    fileSizeBytes: 842_000,
    submittedAt: "2026-10-18",
    status: "approved",
    source: "demo",
  },
  {
    slotId: "business-address-proof",
    category: "business_contact",
    documentName: "Business Address Proof",
    fileName: "address-proof-scan.jpg",
    fileType: "image/jpeg",
    fileSizeBytes: 1_230_000,
    submittedAt: "2026-10-20",
    status: "rejected",
    rejectionReason: "The uploaded document is blurry and the address is not clearly legible. Please resubmit a clearer scan or photo.",
    source: "demo",
  },
];

const DOCUMENTS_STORAGE_KEY = "tripconsole:operator-verification-documents";

function readPersistedDocuments(): VerificationDocument[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(DOCUMENTS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as VerificationDocument[]) : null;
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writePersistedDocuments(documents: VerificationDocument[]) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(DOCUMENTS_STORAGE_KEY, JSON.stringify(documents));
  } catch {
    // sessionStorage unavailable — submissions just won't survive a
    // reload; in-memory state for this render still works.
  }
}

/** Same `?demo=1` seed-once-then-persist convention as every other
 *  Operator data module. Without the flag (or after any real submission
 *  has happened this session), a genuinely new Operator has zero document
 *  records — i.e. Level 0 Unverified with every required slot showing
 *  "Not Submitted", exactly as Task 3 specifies. */
export function getVerificationDocuments(demo: boolean): VerificationDocument[] {
  const persisted = readPersistedDocuments();
  if (persisted) return applyAdminDecisions(persisted);
  if (!demo) return [];
  writePersistedDocuments(SEED_DOCUMENTS);
  return SEED_DOCUMENTS;
}

/** The only write path for an Operator's own document selection. Always
 *  sets status "submitted" — never "approved", never anything else —
 *  satisfying "Do not automatically approve submitted documents" by
 *  construction. Replaces any existing record for the same slot (this is
 *  how both a first submission and a resubmission-after-rejection work:
 *  there is exactly one current record per slot, never a growing history). */
export function submitDocument(input: {
  slotId: string;
  category: VerificationDocumentCategory;
  documentName: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
}): VerificationDocument[] {
  const current = getVerificationDocuments(false);
  const withoutSlot = current.filter((d) => d.slotId !== input.slotId);
  const newDoc: VerificationDocument = {
    ...input,
    submittedAt: new Date().toISOString().slice(0, 10),
    status: "submitted",
    source: "operator",
  };
  const next = [...withoutSlot, newDoc];
  writePersistedDocuments(next);
  sendOperatorInboxRequest(next);
  return next;
}

// ─── Demo inbox (lib/demo-inbox.ts) ─────────────────────────────────────
// The Admin Panel decides this Operator's registration and documents.
// Submitting a document (or finishing onboarding) sends the registration
// to the admin; the admin's per-document decisions come back here.

/** Sends (or refreshes) this browser's Operator registration in the
 *  admin's verification queue. Does nothing before onboarding is done. */
export function sendOperatorInboxRequest(documents: VerificationDocument[] = getVerificationDocuments(false)) {
  const state = getOperatorOnboarding();
  if (!state || state.step !== "complete") return;
  const b = state.business;
  const bySlot = new Map(documents.map((d) => [d.slotId, d]));
  submitInboxRequest({
    id: "operator",
    kind: "operator",
    title: b.businessName,
    subtitle: [b.businessTypes.map((t) => BUSINESS_TYPE_OPTIONS.find((o) => o.id === t)?.label ?? t).join(", "), b.city].filter(Boolean).join(" · "),
    submittedAt: state.completedAt ?? undefined,
    details: [
      ["Contact person", b.contactPersonName || "—"],
      ["Services", b.businessTypes.map((t) => BUSINESS_TYPE_OPTIONS.find((o) => o.id === t)?.label ?? t).join(", ")],
      ["City", [b.city, b.state].filter(Boolean).join(", ")],
      ["Phone", b.businessPhone],
      ["Email", b.businessEmail || state.accountEmail],
      ["Address", [b.address, b.pinCode].filter(Boolean).join(", ")],
    ],
    documents: REQUIRED_DOCUMENT_SLOTS.filter((slot) => slot.required || bySlot.has(slot.id)).map((slot) => {
      const doc = bySlot.get(slot.id);
      if (!doc || doc.status === "not_submitted") return { key: slot.id, name: slot.name, required: slot.required, submittedAt: "", status: "missing" as const };
      const status = doc.status === "approved" ? "approved" : doc.status === "rejected" ? "rejected" : "submitted";
      return { key: slot.id, name: slot.name, required: slot.required, submittedAt: `${doc.submittedAt}:${doc.fileName}`, status, reason: doc.rejectionReason };
    }),
  });
}

/** Applies the admin's decisions to documents still waiting for review. */
function applyAdminDecisions(documents: VerificationDocument[]): VerificationDocument[] {
  const request = getInboxRequest("operator");
  if (!request) return documents;
  let changed = false;
  const next = documents.map((d) => {
    if (d.status !== "submitted" && d.status !== "under_review") return d;
    const decided = request.documents.find((x) => x.key === d.slotId && x.submittedAt === `${d.submittedAt}:${d.fileName}`);
    if (!decided || (decided.status !== "approved" && decided.status !== "rejected")) return d;
    changed = true;
    return { ...d, status: decided.status, rejectionReason: decided.status === "rejected" ? decided.reason : undefined };
  });
  if (changed) writePersistedDocuments(next);
  return next;
}

/** Demo-simulation only — advances one document's review status. Called
 *  exclusively from the isolated "Simulate Admin Review" panel
 *  (components/operator/verification/admin-simulation-panel.tsx), gated
 *  there to forward-only transitions, mirroring how
 *  lib/operator-bookings-mock.ts#updateBookingStatus guards its own
 *  workflow. This is explicitly NOT something the normal Operator
 *  experience exposes — see Task 6/9's "isolate demo review controls". */
export function simulateReviewOutcome(slotId: string, next: "under_review" | "approved" | "rejected", rejectionReason?: string): VerificationDocument[] {
  const current = getVerificationDocuments(false);
  const updated = current.map((d) =>
    d.slotId === slotId ? { ...d, status: next, rejectionReason: next === "rejected" ? rejectionReason || d.rejectionReason : undefined } : d
  );
  writePersistedDocuments(updated);
  return updated;
}

export interface VerificationProgress {
  total: number;
  approved: number;
  rejected: number;
  pending: number;
  remaining: number;
  percent: number;
}

/** Every count here is derived live from `documents` — nothing is
 *  hardcoded. Only the 2 REQUIRED slots count toward progress; the
 *  optional "additional" slot never affects remaining/percent. */
export function getVerificationProgress(documents: VerificationDocument[]): VerificationProgress {
  const requiredSlots = REQUIRED_DOCUMENT_SLOTS.filter((s) => s.required);
  const bySlot = new Map(documents.map((d) => [d.slotId, d]));

  let approved = 0;
  let rejected = 0;
  let pending = 0;
  let remaining = 0;

  for (const slot of requiredSlots) {
    const doc = bySlot.get(slot.id);
    if (!doc || doc.status === "not_submitted") remaining++;
    else if (doc.status === "approved") approved++;
    else if (doc.status === "rejected") rejected++;
    else pending++; // "submitted" | "under_review"
  }

  const total = requiredSlots.length;
  return { total, approved, rejected, pending, remaining, percent: total === 0 ? 0 : Math.round((approved / total) * 100) };
}

/** True only once every required slot is approved — the one precondition
 *  the simulate-admin panel enforces before allowing "Grant Verified", so
 *  even the demo simulation can't hand out Verified status arbitrarily. */
export function isEligibleForVerified(documents: VerificationDocument[]): boolean {
  const progress = getVerificationProgress(documents);
  return progress.total > 0 && progress.approved === progress.total;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
