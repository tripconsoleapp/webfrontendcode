"use client";

/**
 * Admin Panel — Operator and Coordinator verification queue.
 *
 * Report §3.3: registration → application received → admin review →
 * document verification → approved or rejected. Registration alone is
 * never verification: every application starts as "pending".
 *
 * Demo data: the seed applications below are fictional and labelled as
 * demo in the UI. Decisions persist in localStorage for this browser and
 * every decision writes an audit-log entry with the admin's reason.
 *
 * Backend mode (demo mode off): Operator applications come from
 * GET /operators/verification/pending and each decision is sent as
 * document reviews (PATCH /operators/verification/documents/:id/review).
 * The backend recalculates the operator's verification status and writes
 * the audit entry. Coordinator verification is not in the backend yet.
 */

import { useMemo } from "react";
import { createBrowserStore, useIsClient } from "./browser-store";
import { decideInboxRequest, getInboxRequest, useDemoInbox, type InboxDocument, type InboxRequest } from "@/lib/demo-inbox";
import { appendAuditEntry } from "./audit-log";
import { adminFetch } from "./backend-client";
import type { AdminSession } from "./session";

export type ApplicantType = "OPERATOR" | "COORDINATOR";
export type ApplicationStatus = "pending" | "info_requested" | "approved" | "rejected";

export const APPLICANT_TYPE_LABEL: Record<ApplicantType, string> = {
  OPERATOR: "Operator",
  COORDINATOR: "Field Coordinator",
};

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  pending: "Pending review",
  info_requested: "Info requested",
  approved: "Approved",
  rejected: "Rejected",
};

export const APPLICATION_STATUS_CLASS: Record<ApplicationStatus, string> = {
  pending: "bg-orange/10 text-orange",
  info_requested: "bg-navy/10 text-navy",
  approved: "bg-mint text-navy",
  rejected: "bg-red-50 text-red-700",
};

export interface SubmittedDocument {
  name: string;
  /** The admin ticks each document as checked before approving. */
  required: boolean;
  /** Backend mode only: the OperatorDocument id and its review state.
   *  "missing" is a required document the operator hasn't uploaded. */
  id?: string;
  state?: "pending" | "verified" | "rejected" | "missing";
}

export interface VerificationDecision {
  status: Exclude<ApplicationStatus, "pending">;
  byId: string;
  byName: string;
  at: string;
  reason: string;
}

export interface VerificationApplication {
  id: string;
  applicantType: ApplicantType;
  /** Business name for an Operator, person's name for a Coordinator. */
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  /** Operator: service categories. Coordinator: languages / regions. */
  categories: string[];
  submittedAt: string;
  documents: SubmittedDocument[];
  status: ApplicationStatus;
  decisions: VerificationDecision[];
  /** "website": sent from this browser's website in demo mode
   *  (lib/demo-inbox.ts), as opposed to a fixed sample. */
  source?: "website";
}

const OPERATOR_DOCS: SubmittedDocument[] = [
  { name: "Business registration certificate", required: true },
  { name: "GST certificate", required: true },
  { name: "Owner ID proof", required: true },
  { name: "Bank account proof", required: true },
];

const VEHICLE_DOCS: SubmittedDocument[] = [
  ...OPERATOR_DOCS,
  { name: "Vehicle registration (RC)", required: true },
  { name: "Vehicle insurance", required: true },
  { name: "Tourist permit", required: false },
];

const COORDINATOR_DOCS: SubmittedDocument[] = [
  { name: "Government ID proof", required: true },
  { name: "Address proof", required: true },
  { name: "Police clearance certificate", required: true },
  { name: "First-aid certificate", required: false },
];

const SEED: VerificationApplication[] = [
  {
    id: "app-op-001", applicantType: "OPERATOR", name: "Malabar Coaches (Demo)", contactPerson: "Rafeeq K.",
    phone: "90000 10001", email: "malabar-coaches@demo.local", city: "Kozhikode", categories: ["Vehicle"],
    submittedAt: "2026-12-12T09:20:00.000Z", documents: VEHICLE_DOCS, status: "pending", decisions: [],
  },
  {
    id: "app-op-002", applicantType: "OPERATOR", name: "Lakeview Homestays (Demo)", contactPerson: "Anitha J.",
    phone: "90000 10002", email: "lakeview@demo.local", city: "Kumarakom", categories: ["Hotel"],
    submittedAt: "2026-12-13T14:05:00.000Z", documents: OPERATOR_DOCS, status: "pending", decisions: [],
  },
  {
    id: "app-op-003", applicantType: "OPERATOR", name: "Spice Route Kitchen (Demo)", contactPerson: "Joseph M.",
    phone: "90000 10003", email: "spiceroute@demo.local", city: "Kochi", categories: ["Restaurant"],
    submittedAt: "2026-12-14T08:40:00.000Z", documents: OPERATOR_DOCS, status: "pending", decisions: [],
  },
  {
    id: "app-op-004", applicantType: "OPERATOR", name: "Highrange Travels (Demo)", contactPerson: "Biju P.",
    phone: "90000 10004", email: "highrange@demo.local", city: "Munnar", categories: ["Vehicle", "Hotel"],
    submittedAt: "2026-12-10T11:15:00.000Z", documents: VEHICLE_DOCS, status: "info_requested",
    decisions: [{ status: "info_requested", byId: "demo-admin-provider", byName: "Provider Manager (Demo)", at: "2026-12-11T10:00:00.000Z", reason: "Vehicle insurance copy is unreadable; please upload a clearer scan." }],
  },
  {
    id: "app-co-001", applicantType: "COORDINATOR", name: "Arun Mohan (Demo)", contactPerson: "Arun Mohan",
    phone: "90000 20001", email: "arun.coord@demo.local", city: "Thrissur", categories: ["Malayalam", "English", "Central Kerala"],
    submittedAt: "2026-12-13T07:30:00.000Z", documents: COORDINATOR_DOCS, status: "pending", decisions: [],
  },
  {
    id: "app-co-002", applicantType: "COORDINATOR", name: "Fathima Nazar (Demo)", contactPerson: "Fathima Nazar",
    phone: "90000 20002", email: "fathima.coord@demo.local", city: "Kannur", categories: ["Malayalam", "Hindi", "North Kerala"],
    submittedAt: "2026-12-14T12:10:00.000Z", documents: COORDINATOR_DOCS, status: "pending", decisions: [],
  },
  {
    id: "app-co-003", applicantType: "COORDINATOR", name: "Vishnu Raj (Demo)", contactPerson: "Vishnu Raj",
    phone: "90000 20003", email: "vishnu.coord@demo.local", city: "Thiruvananthapuram", categories: ["Malayalam", "Tamil", "South Kerala"],
    submittedAt: "2026-12-08T16:45:00.000Z", documents: COORDINATOR_DOCS, status: "approved",
    decisions: [{ status: "approved", byId: "demo-admin-provider", byName: "Provider Manager (Demo)", at: "2026-12-09T09:30:00.000Z", reason: "All required documents checked." }],
  },
];

const store = createBrowserStore<VerificationApplication[]>({ key: "tripconsole:admin-verification-queue", storage: "local", fallback: SEED });
const read = store.get;
const write = store.set;

export function isOpen(app: VerificationApplication) {
  return app.status === "pending" || app.status === "info_requested";
}

/**
 * Records a decision. Approving requires every required document to be
 * marked as checked by the caller; every decision requires a reason.
 * Throws on a rule violation so the UI can never skip them.
 */
export function decideApplication(
  session: AdminSession,
  appId: string,
  status: VerificationDecision["status"],
  reason: string,
  checkedDocuments: string[]
): VerificationApplication[] {
  if (appId.startsWith(INBOX_PREFIX)) {
    decideWebsiteApplication(session, appId, status, reason, checkedDocuments);
    return read();
  }
  const apps = read();
  const app = apps.find((a) => a.id === appId);
  if (!app) throw new Error("Application not found.");
  if (!isOpen(app)) throw new Error("This application has already been decided.");
  if (!reason.trim()) throw new Error("A reason is required.");
  if (status === "approved") {
    const missing = app.documents.filter((d) => d.required && !checkedDocuments.includes(d.name));
    if (missing.length > 0) throw new Error(`Check every required document first: ${missing.map((d) => d.name).join(", ")}.`);
  }

  const decision: VerificationDecision = { status, byId: session.id, byName: session.name, at: new Date().toISOString(), reason: reason.trim() };
  const next = apps.map((a) => (a.id === appId ? { ...a, status, decisions: [...a.decisions, decision] } : a));
  write(next);
  appendAuditEntry({
    actorId: session.id,
    actorName: session.name,
    actorRoles: session.roles,
    action: status === "approved" ? "verification.approve" : status === "rejected" ? "verification.reject" : "verification.request_info",
    target: `${APPLICANT_TYPE_LABEL[app.applicantType]} application: ${app.name}`,
    reason: reason.trim(),
  });
  return next;
}

export function useVerificationQueue() {
  const samples = store.useValue();
  const inbox = useDemoInbox();
  const loaded = useIsClient();
  const apps = useMemo(
    () => [...inbox.requests.filter((r) => r.kind === "operator" || r.kind === "coordinator").map(inboxToApplication), ...samples],
    [inbox, samples]
  );
  return { apps, loaded };
}

// ─── Demo mode: applications sent from the website (lib/demo-inbox.ts) ──

const INBOX_PREFIX = "inbox:";

const INBOX_DOC_STATE: Record<InboxDocument["status"], NonNullable<SubmittedDocument["state"]>> = {
  missing: "missing",
  submitted: "pending",
  approved: "verified",
  rejected: "rejected",
};

function detail(request: InboxRequest, label: string) {
  return request.details.find(([l]) => l === label)?.[1] ?? "—";
}

function inboxToApplication(request: InboxRequest): VerificationApplication {
  const categories = detail(request, request.kind === "operator" ? "Services" : "Languages");
  return {
    id: `${INBOX_PREFIX}${request.id}`,
    applicantType: request.kind === "operator" ? "OPERATOR" : "COORDINATOR",
    name: request.title || "(no name)",
    contactPerson: detail(request, "Contact person"),
    phone: detail(request, "Phone"),
    email: detail(request, "Email"),
    city: detail(request, "City"),
    categories: categories === "—" ? [] : categories.split(", "),
    submittedAt: request.submittedAt,
    documents: request.documents.map((d) => ({ id: d.key, name: d.name, required: d.required, state: INBOX_DOC_STATE[d.status] })),
    status: request.status,
    decisions: request.history.map((h) => ({ status: h.status, byId: "", byName: h.byName, at: h.at, reason: h.reason })),
    source: "website",
  };
}

function decideWebsiteApplication(session: AdminSession, appId: string, status: VerificationDecision["status"], reason: string, checkedDocuments: string[]) {
  const request = getInboxRequest(appId.slice(INBOX_PREFIX.length));
  if (!request) throw new Error("Application not found.");
  const app = inboxToApplication(request);
  if (!isOpen(app)) throw new Error("This application has already been decided.");
  if (!reason.trim()) throw new Error("A reason is required.");
  const pending = app.documents.filter((d) => d.state === "pending");
  if (pending.length === 0) throw new Error("There are no documents waiting for review.");
  if (status === "approved") {
    const notReady = app.documents.filter((d) => d.required && d.state !== "verified" && !(d.state === "pending" && checkedDocuments.includes(d.name)));
    if (notReady.length > 0) throw new Error(`Every required document must be uploaded and checked first: ${notReady.map((d) => d.name).join(", ")}.`);
  }
  if (status === "info_requested" && pending.every((d) => checkedDocuments.includes(d.name))) {
    throw new Error("Untick the documents that need to be uploaded again.");
  }
  const checkedKeys = app.documents.filter((d) => checkedDocuments.includes(d.name)).map((d) => d.id ?? d.name);
  decideInboxRequest(request.id, { status, reason: reason.trim(), byName: session.name, at: new Date().toISOString() }, checkedKeys);
  appendAuditEntry({
    actorId: session.id,
    actorName: session.name,
    actorRoles: session.roles,
    action: status === "approved" ? "verification.approve" : status === "rejected" ? "verification.reject" : "verification.request_info",
    target: `${APPLICANT_TYPE_LABEL[app.applicantType]} application: ${app.name}`,
    reason: reason.trim(),
  });
}

// ─── Backend mode ────────────────────────────────────────────────────────

type BackendDocumentStatus = "PENDING" | "VERIFIED" | "REJECTED";

interface BackendPendingOperator {
  id: string;
  businessName: string;
  city: string;
  district: string;
  verificationStatus: "PENDING" | "VERIFIED" | "TRUSTED" | "SUSPENDED";
  createdAt: string;
  user: { email: string | null; phone: string | null } | null;
  documents: { id: string; documentType: string; status: BackendDocumentStatus; createdAt: string }[];
}

export const BACKEND_DOCUMENT_LABEL: Record<string, string> = {
  BUSINESS_REGISTRATION: "Business registration certificate",
  GST_CERTIFICATE: "GST certificate",
  BANK_DETAILS: "Bank account details",
  ADDRESS_PROOF: "Address proof",
  PAN_CARD: "PAN card",
};

/** The backend marks an operator VERIFIED once these are approved
 *  (operator-verification.service.ts#recalculateVerificationStatus). */
const BACKEND_REQUIRED_DOCUMENTS = ["BUSINESS_REGISTRATION", "BANK_DETAILS"];

const DOC_STATE: Record<BackendDocumentStatus, NonNullable<SubmittedDocument["state"]>> = {
  PENDING: "pending",
  VERIFIED: "verified",
  REJECTED: "rejected",
};

function toApplication(op: BackendPendingOperator): VerificationApplication {
  const uploaded: SubmittedDocument[] = op.documents.map((d) => ({
    id: d.id,
    name: BACKEND_DOCUMENT_LABEL[d.documentType] ?? d.documentType,
    required: BACKEND_REQUIRED_DOCUMENTS.includes(d.documentType),
    state: DOC_STATE[d.status],
  }));
  const missing: SubmittedDocument[] = BACKEND_REQUIRED_DOCUMENTS.filter((t) => !op.documents.some((d) => d.documentType === t)).map((t) => ({
    name: BACKEND_DOCUMENT_LABEL[t] ?? t,
    required: true,
    state: "missing",
  }));

  const anyPending = uploaded.some((d) => d.state === "pending");
  const allRejected = uploaded.length > 0 && uploaded.every((d) => d.state === "rejected");
  let status: ApplicationStatus;
  if (op.verificationStatus === "VERIFIED" || op.verificationStatus === "TRUSTED") status = "approved";
  else if (anyPending) status = uploaded.some((d) => d.state === "rejected") ? "info_requested" : "pending";
  else if (allRejected) status = "rejected";
  // Nothing left to review, but some documents were rejected or required
  // ones are missing: waiting for the operator to upload them.
  else status = "info_requested";

  return {
    id: op.id,
    applicantType: "OPERATOR",
    name: op.businessName,
    contactPerson: "—",
    phone: op.user?.phone ?? "—",
    email: op.user?.email ?? "—",
    city: op.district && op.district !== op.city ? `${op.city}, ${op.district}` : op.city,
    categories: [],
    submittedAt: op.createdAt,
    documents: [...uploaded, ...missing],
    status,
    decisions: [],
  };
}

export async function loadBackendApplications(): Promise<VerificationApplication[]> {
  const operators = await adminFetch<BackendPendingOperator[]>("/operators/verification/pending");
  return operators.map(toApplication);
}

/**
 * Sends a decision to the backend as document reviews:
 * - approve: every pending document is approved (required ones must be ticked);
 * - reject: every pending document is rejected with the reason;
 * - request info: documents the admin did NOT tick are rejected with the
 *   reason, so the operator re-uploads just those; ticked ones are approved.
 */
export async function decideBackendApplication(app: VerificationApplication, status: VerificationDecision["status"], reason: string, checkedDocuments: string[]) {
  if (!reason.trim()) throw new Error("A reason is required.");
  const pending = app.documents.filter((d) => d.state === "pending" && d.id);
  if (pending.length === 0) throw new Error("There are no documents waiting for review.");

  if (status === "approved") {
    const missing = app.documents.filter((d) => d.required && (d.state === "missing" || (d.state === "pending" && !checkedDocuments.includes(d.name))));
    if (missing.length > 0) throw new Error(`Every required document must be uploaded and checked first: ${missing.map((d) => d.name).join(", ")}.`);
  }
  if (status === "info_requested" && pending.every((d) => checkedDocuments.includes(d.name))) {
    throw new Error("Untick the documents the operator needs to upload again.");
  }

  for (const doc of pending) {
    const approve = status === "approved" || (status === "info_requested" && checkedDocuments.includes(doc.name));
    await adminFetch(`/operators/verification/documents/${doc.id}/review`, {
      method: "PATCH",
      body: approve ? { action: "APPROVE" } : { action: "REJECT", rejectionNote: reason.trim() },
    });
  }
}
