"use client";

/**
 * Field Coordinator incident reporting — Phase 14. Same sessionStorage-
 * backed, "frontend-only mock" convention as every other Coordinator
 * module (lib/coordinator-trip-execution-mock.ts,
 * lib/coordinator-verification-mock.ts), with its OWN storage key,
 * completely separate from onboarding, assignments, trip execution, and
 * verification — submitting an incident never reads or writes any of
 * those, and never changes a trip's execution status (Task 9: "Do not
 * alter trip status when an incident is submitted").
 *
 * This module only ever ADDS incident records. There is no update/delete
 * export at all for the Coordinator side — Task 5 ("Coordinators must not
 * be able to edit or delete submitted reports") is satisfied structurally,
 * not just by UI omission. `simulateStatusChange` is the one exception,
 * and it is clearly demo-only — mirrors
 * lib/coordinator-verification-mock.ts#simulateReviewOutcome, called
 * exclusively from the isolated, `?adminSim=1`-gated simulation panel.
 *
 * TODO(backend): once a real incident-reporting endpoint exists, this
 * module is what would be replaced with real API calls — every component
 * reading from it keeps working unchanged.
 */

export type IncidentCategory = "delay" | "accommodation_issue" | "safety_concern" | "other";

export const INCIDENT_CATEGORIES: { id: IncidentCategory; label: string }[] = [
  { id: "delay", label: "Delay" },
  { id: "accommodation_issue", label: "Accommodation Issue" },
  { id: "safety_concern", label: "Safety Concern" },
  { id: "other", label: "Other" },
];

export const INCIDENT_CATEGORY_LABEL: Record<IncidentCategory, string> = Object.fromEntries(
  INCIDENT_CATEGORIES.map((c) => [c.id, c.label])
) as Record<IncidentCategory, string>;

export type IncidentStatus = "submitted" | "under_review" | "resolved";

export const INCIDENT_STATUS_LABEL: Record<IncidentStatus, string> = {
  submitted: "Submitted",
  under_review: "Under Review",
  resolved: "Resolved",
};

export const INCIDENT_STATUS_BADGE_CLASS: Record<IncidentStatus, string> = {
  submitted: "bg-orange/10 text-orange",
  under_review: "bg-orange/10 text-orange",
  resolved: "bg-mint/40 text-navy",
};

export const INCIDENT_TITLE_MAX_LENGTH = 120;
export const INCIDENT_DESCRIPTION_MAX_LENGTH = 1000;

export interface IncidentRecord {
  id: string;
  assignmentId: string;
  tripTitle: string;
  category: IncidentCategory;
  title: string;
  description: string;
  submittedAt: string;
  status: IncidentStatus;
  updatedAt: string;
}

const STORAGE_KEY = "tripconsole:coordinator-incidents";

function isValidCategory(value: unknown): value is IncidentCategory {
  return typeof value === "string" && INCIDENT_CATEGORIES.some((c) => c.id === value);
}

function isValidStatus(value: unknown): value is IncidentStatus {
  return value === "submitted" || value === "under_review" || value === "resolved";
}

function isValidRecord(value: unknown): value is IncidentRecord {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.assignmentId === "string" &&
    typeof v.tripTitle === "string" &&
    isValidCategory(v.category) &&
    typeof v.title === "string" &&
    typeof v.description === "string" &&
    typeof v.submittedAt === "string" &&
    isValidStatus(v.status) &&
    typeof v.updatedAt === "string"
  );
}

function isValidRecords(value: unknown): value is IncidentRecord[] {
  return Array.isArray(value) && value.every(isValidRecord);
}

function readRecords(): IncidentRecord[] | null {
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

function writeRecords(records: IncidentRecord[]) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // sessionStorage unavailable — submissions just won't survive a
    // reload; in-memory state for this render still works.
  }
}

/** Gracefully falls back to "no incidents yet" for missing OR corrupted
 *  stored data — never throws, never crashes the page. */
export function getIncidents(): IncidentRecord[] {
  return readRecords() ?? [];
}

export function getIncidentsForAssignment(assignmentId: string): IncidentRecord[] {
  return getIncidents().filter((r) => r.assignmentId === assignmentId);
}

export interface IncidentCounts {
  total: number;
  submitted: number;
  underReview: number;
  resolved: number;
}

/** Every count is derived live from `records` — nothing hardcoded (Task
 *  8: "Counts must come from actual incident records, not hardcoded
 *  values"). */
export function getIncidentCounts(records: IncidentRecord[]): IncidentCounts {
  return {
    total: records.length,
    submitted: records.filter((r) => r.status === "submitted").length,
    underReview: records.filter((r) => r.status === "under_review").length,
    resolved: records.filter((r) => r.status === "resolved").length,
  };
}

export interface SubmitIncidentInput {
  assignmentId: string;
  tripTitle: string;
  category: IncidentCategory;
  title: string;
  description: string;
}

export interface SubmitIncidentResult {
  records: IncidentRecord[];
  incident: IncidentRecord | null;
}

/**
 * The ONLY way a new incident record is ever created. Re-validates every
 * field itself (never trusting the form's own validation alone — same
 * defense-in-depth convention as every status-changing mutator in
 * lib/coordinator-trip-execution-mock.ts) and refuses silently
 * (`incident: null`, `records` unchanged) rather than throwing if the
 * category is unrecognized or title/description is empty, whitespace-only,
 * or over the max length.
 */
export function submitIncident(input: SubmitIncidentInput): SubmitIncidentResult {
  const current = getIncidents();
  const title = input.title.trim();
  const description = input.description.trim();

  if (
    !isValidCategory(input.category) ||
    !title ||
    !description ||
    title.length > INCIDENT_TITLE_MAX_LENGTH ||
    description.length > INCIDENT_DESCRIPTION_MAX_LENGTH
  ) {
    return { records: current, incident: null };
  }

  const now = new Date().toISOString();
  // Prefixed distinctly from anything else and made unique via
  // Date.now()+random (mirrors lib/operator-listings-mock.ts#createListing)
  // so a new incident can never collide with an existing one.
  const id = `incident-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const incident: IncidentRecord = {
    id,
    assignmentId: input.assignmentId,
    tripTitle: input.tripTitle,
    category: input.category,
    title,
    description,
    submittedAt: now,
    status: "submitted",
    updatedAt: now,
  };
  const next = [...current, incident];
  writeRecords(next);
  return { records: next, incident };
}

/** Demo-simulation only — called exclusively from the isolated,
 *  explicitly-gated "Simulate Admin Review" panel, never from the
 *  Coordinator's own incident-reporting flow. This is the ONLY export in
 *  this module that can change an existing record, and it only ever
 *  changes `status`/`updatedAt` — never the incident's own
 *  title/description/category/trip, which stay exactly as the Coordinator
 *  submitted them. */
export function simulateIncidentStatusChange(incidentId: string, next: IncidentStatus): IncidentRecord[] {
  const current = getIncidents();
  const updated = current.map((r) => (r.id === incidentId ? { ...r, status: next, updatedAt: new Date().toISOString() } : r));
  writeRecords(updated);
  return updated;
}
