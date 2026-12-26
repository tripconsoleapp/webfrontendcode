"use client";

/**
 * Admin Panel — audit log.
 *
 * Every admin action that changes something (and every sign-in and
 * sign-out) is appended here. Entries are never edited or deleted from
 * the UI: the report's rule is that important admin actions are recorded.
 *
 * Demo mode: localStorage in this browser.
 * Backend mode: read from the backend's append-only AuditLog table
 * (GET /admin/audit-logs), which the backend writes in the same request
 * as the action, so an entry can't be skipped or forged from the browser.
 */

import { createBrowserStore, useIsClient } from "./browser-store";
import { adminFetch } from "./backend-client";
import { ROLE_LABEL, type AdminRole } from "./roles";

export type AuditAction =
  | "auth.sign_in"
  | "auth.sign_out"
  | "verification.approve"
  | "verification.reject"
  | "verification.request_info"
  | "listing.approve"
  | "listing.reject"
  | "trip.approve"
  | "trip.request_changes"
  | "booking.cancel";

export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
  "auth.sign_in": "Signed in",
  "auth.sign_out": "Signed out",
  "verification.approve": "Approved application",
  "verification.reject": "Rejected application",
  "verification.request_info": "Requested more information",
  "listing.approve": "Approved listing",
  "listing.reject": "Rejected listing",
  "trip.approve": "Approved trip cost",
  "trip.request_changes": "Requested trip changes",
  "booking.cancel": "Cancelled booking",
};

export interface AuditEntry {
  id: string;
  at: string; // ISO timestamp
  actorId: string;
  actorName: string;
  actorRoles: AdminRole[];
  action: AuditAction;
  /** What the action was taken on, e.g. "Operator application: Malabar Coaches". */
  target?: string;
  /** Free-text reason the admin gave, where the action requires one. */
  reason?: string;
}

const store = createBrowserStore<AuditEntry[]>({ key: "tripconsole:admin-audit-log", storage: "local", fallback: [] });

export function appendAuditEntry(entry: Omit<AuditEntry, "id" | "at">): AuditEntry {
  const full: AuditEntry = {
    ...entry,
    id: `audit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
  };
  store.set([full, ...store.get()]);
  return full;
}

/** Newest first. Updates whenever any tab of this app appends an entry. */
export function useAuditLog() {
  const entries = store.useValue();
  const loaded = useIsClient();
  return { entries, loaded };
}

// ─── One row shape for both sources, used by the log page and dashboard ──

export type AuditKind = "verification" | "auth" | "other";

export interface AuditRow {
  id: string;
  at: string;
  actor: string;
  actorDetail: string;
  action: string;
  kind: AuditKind;
  target?: string;
  reason?: string;
}

export function demoEntryToRow(e: AuditEntry): AuditRow {
  return {
    id: e.id,
    at: e.at,
    actor: e.actorName,
    actorDetail: e.actorRoles.map((r) => ROLE_LABEL[r]).join(", "),
    action: AUDIT_ACTION_LABEL[e.action],
    kind: e.action.startsWith("verification.") ? "verification" : e.action.startsWith("auth.") ? "auth" : "other",
    target: e.target,
    reason: e.reason,
  };
}

interface BackendAuditLog {
  id: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  newState: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  user: { email: string | null; phone: string | null; role: string } | null;
}

const BACKEND_ACTION_LABEL: Record<string, string> = {
  LOGIN_SUCCESS: "Signed in",
  LOGIN_FAILED: "Failed sign-in",
  ACCOUNT_LOCKED: "Account locked",
  TOKEN_REUSE_DETECTED: "Token reuse detected",
  TOKEN_REFRESH: "Session refreshed",
  LOGOUT: "Signed out",
  ENTITY_UPDATE: "Updated",
  ENTITY_CREATE: "Created",
  ENTITY_DELETE: "Deleted",
  STATUS_UPDATED: "Status changed",
  OTP_REQUESTED: "OTP requested",
  OTP_VERIFIED: "OTP verified",
  OTP_FAILED: "OTP failed",
};

const AUTH_ACTIONS = new Set(["LOGIN_SUCCESS", "LOGIN_FAILED", "ACCOUNT_LOCKED", "TOKEN_REUSE_DETECTED", "TOKEN_REFRESH", "LOGOUT", "OTP_REQUESTED", "OTP_VERIFIED", "OTP_FAILED"]);

function backendLogToRow(log: BackendAuditLog): AuditRow {
  const meta = log.metadata ?? {};
  const isDocReview = log.entityType === "OperatorDocument";
  const reviewAction = typeof meta.reviewAction === "string" ? meta.reviewAction : null;
  const action = isDocReview && reviewAction
    ? reviewAction === "APPROVE" ? "Approved document" : "Rejected document"
    : BACKEND_ACTION_LABEL[log.action] ?? log.action;
  const docLabel = typeof meta.documentType === "string" ? meta.documentType.replace(/_/g, " ").toLowerCase() : "document";
  const target = isDocReview && typeof meta.businessName === "string" ? `${meta.businessName}: ${docLabel}` : log.entityType && log.entityType !== "REQUEST" ? `${log.entityType} ${log.entityId ?? ""}`.trim() : undefined;
  const note = log.newState && typeof log.newState.rejectionNote === "string" ? log.newState.rejectionNote : undefined;
  return {
    id: log.id,
    at: log.createdAt,
    actor: log.user?.email ?? log.user?.phone ?? "System",
    actorDetail: log.user?.role ?? "",
    action,
    kind: isDocReview ? "verification" : AUTH_ACTIONS.has(log.action) ? "auth" : "other",
    target,
    reason: note,
  };
}

/** The latest backend audit entries for every user (sign-ins, sign-outs,
 *  document reviews, …), newest first. */
export async function loadBackendAuditRows(limit = 100): Promise<AuditRow[]> {
  const res = await adminFetch<{ data: BackendAuditLog[] }>(`/admin/audit-logs?limit=${limit}`);
  return res.data.map(backendLogToRow);
}
