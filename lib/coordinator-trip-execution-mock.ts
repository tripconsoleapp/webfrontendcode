"use client";

/**
 * Field Coordinator trip execution — Phase 13. A separate module and
 * separate sessionStorage key from Phase 12's
 * `tripconsole:coordinator-assignments` (which only ever records whether
 * an assignment was accepted or declined) — this module owns what
 * happens to an assignment AFTER it's accepted: its execution status
 * (Upcoming/Ongoing/Completed) and its 3-task checklist. Keeping these
 * separate means a Phase 12 accept/decline action and a Phase 13 trip-
 * execution update can never collide or overwrite each other's record.
 *
 * Every mutator here is also the ONE place that enforces the valid
 * status-transition rules (Task 4/5) — UI components never set `status`
 * or a checklist flag directly; they only ever call `startTrip`,
 * `completeChecklistTask`, or `completeTrip`, each of which refuses
 * silently (returns the array unchanged) for an invalid transition. This
 * is a defense-in-depth guard: the UI also disables the corresponding
 * controls, but the data layer never trusts that alone.
 *
 * TODO(backend): once a real trip-execution endpoint exists, this module
 * is what would be replaced with real API calls — every component
 * reading from it keeps working unchanged.
 */

export type TripExecutionStatus = "upcoming" | "ongoing" | "completed";

export const CHECKLIST_TASK_IDS = ["bus_arrival", "hotel_checkin", "attendance"] as const;
export type ChecklistTaskId = (typeof CHECKLIST_TASK_IDS)[number];

export interface ChecklistTaskDef {
  id: ChecklistTaskId;
  title: string;
  description: string;
}

export const CHECKLIST_TASKS: ChecklistTaskDef[] = [
  { id: "bus_arrival", title: "Bus Arrival Confirmation", description: "Confirm the assigned vehicle has arrived at the meeting point." },
  { id: "hotel_checkin", title: "Hotel Check-in Confirmation", description: "Confirm the group has successfully checked in at the accommodation." },
  { id: "attendance", title: "Attendance Confirmation", description: "Confirm the full group headcount matches the expected group size." },
];

export type ChecklistState = Record<ChecklistTaskId, boolean>;

function emptyChecklist(): ChecklistState {
  return { bus_arrival: false, hotel_checkin: false, attendance: false };
}

export interface TripExecutionRecord {
  assignmentId: string;
  status: TripExecutionStatus;
  checklist: ChecklistState;
  startedAt?: string;
  completedAt?: string;
  checklistUpdatedAt?: Partial<Record<ChecklistTaskId, string>>;
}

const STORAGE_KEY = "tripconsole:coordinator-trip-execution";

function isValidChecklist(value: unknown): value is ChecklistState {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return CHECKLIST_TASK_IDS.every((id) => typeof v[id] === "boolean");
}

function isValidRecords(value: unknown): value is TripExecutionRecord[] {
  return (
    Array.isArray(value) &&
    value.every((r) => {
      if (typeof r !== "object" || r === null) return false;
      const v = r as Record<string, unknown>;
      return typeof v.assignmentId === "string" && typeof v.status === "string" && isValidChecklist(v.checklist);
    })
  );
}

function readRecords(): TripExecutionRecord[] | null {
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

function writeRecords(records: TripExecutionRecord[]) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // sessionStorage unavailable — updates just won't survive a reload;
    // in-memory state for this render still works.
  }
}

/** Gracefully falls back to "no execution records yet" for missing OR
 *  corrupted stored data. */
export function getTripExecutionRecords(): TripExecutionRecord[] {
  return readRecords() ?? [];
}

/** Read-only — never writes. An accepted assignment with no execution
 *  record yet is implicitly "Upcoming" (Task 4: "Newly accepted
 *  assignments start as Upcoming") without needing an explicit record
 *  created at accept time; a record only ever gets written once the trip
 *  actually progresses past that default state. */
export function getTripExecution(assignmentId: string): TripExecutionRecord {
  const existing = getTripExecutionRecords().find((r) => r.assignmentId === assignmentId);
  return existing ?? { assignmentId, status: "upcoming", checklist: emptyChecklist() };
}

function upsert(records: TripExecutionRecord[], updated: TripExecutionRecord): TripExecutionRecord[] {
  const idx = records.findIndex((r) => r.assignmentId === updated.assignmentId);
  if (idx === -1) return [...records, updated];
  const next = records.slice();
  next[idx] = updated;
  return next;
}

/** Upcoming -> Ongoing only. Refuses (returns unchanged) for any other
 *  current status — a completed or already-ongoing trip can never be
 *  "started" again. */
export function startTrip(assignmentId: string): TripExecutionRecord[] {
  const current = getTripExecutionRecords();
  const existing = getTripExecution(assignmentId);
  if (existing.status !== "upcoming") return current;
  const updated: TripExecutionRecord = { ...existing, status: "ongoing", startedAt: new Date().toISOString() };
  const next = upsert(current, updated);
  writeRecords(next);
  return next;
}

/** Only applies to an Ongoing trip, and only ever sets a task to `true`
 *  — there is no code path anywhere that sets a checklist flag back to
 *  `false`, so a completed task can never be "accidentally reset through
 *  normal UI interactions" (Task 5). Refuses silently if the task is
 *  already complete (idempotent, not an error). */
export function completeChecklistTask(assignmentId: string, taskId: ChecklistTaskId): TripExecutionRecord[] {
  const current = getTripExecutionRecords();
  const existing = getTripExecution(assignmentId);
  if (existing.status !== "ongoing" || existing.checklist[taskId]) return current;
  const updated: TripExecutionRecord = {
    ...existing,
    checklist: { ...existing.checklist, [taskId]: true },
    checklistUpdatedAt: { ...existing.checklistUpdatedAt, [taskId]: new Date().toISOString() },
  };
  const next = upsert(current, updated);
  writeRecords(next);
  return next;
}

export function isChecklistComplete(record: TripExecutionRecord): boolean {
  return CHECKLIST_TASK_IDS.every((id) => record.checklist[id]);
}

export function getChecklistProgress(record: TripExecutionRecord): { completed: number; total: number } {
  return { completed: CHECKLIST_TASK_IDS.filter((id) => record.checklist[id]).length, total: CHECKLIST_TASK_IDS.length };
}

/** Ongoing -> Completed only, and only once every checklist task is
 *  complete (Task 5: "Allow the Coordinator to mark a trip Completed
 *  only when all three checklist tasks are completed"). Refuses silently
 *  otherwise — a trip can never skip straight from Upcoming to Completed,
 *  and a completed trip is terminal (no further transition exists). */
export function completeTrip(assignmentId: string): TripExecutionRecord[] {
  const current = getTripExecutionRecords();
  const existing = getTripExecution(assignmentId);
  if (existing.status !== "ongoing" || !isChecklistComplete(existing)) return current;
  const updated: TripExecutionRecord = { ...existing, status: "completed", completedAt: new Date().toISOString() };
  const next = upsert(current, updated);
  writeRecords(next);
  return next;
}
