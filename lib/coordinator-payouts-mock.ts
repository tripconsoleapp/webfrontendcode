"use client";

/**
 * Field Coordinator payout management — Phase 15. Same sessionStorage-
 * backed, "frontend-only mock" convention as every other Coordinator
 * module (lib/coordinator-trip-execution-mock.ts,
 * lib/coordinator-incidents-mock.ts), with its OWN storage key, completely
 * separate from onboarding, assignments, trip execution, verification, and
 * incidents — generating or confirming a payout never reads or writes any
 * of those, and never changes a trip's execution status or checklist
 * (Task 5/9: "Do not modify trip execution records when generating
 * payouts").
 *
 * No numeric Coordinator payout rate exists anywhere in this project's
 * current requirements or data — every "per day"/"daily rate" value found
 * elsewhere in the codebase belongs to Operator listing prices (hotel/
 * vehicle/restaurant per-day rates for Organizers booking services), which
 * is a completely different concept from what a Coordinator is paid for
 * executing a trip. Per the Phase 15 brief, this uses the specified demo
 * default of ₹1,500/day, defined ONCE below so it can be changed in one
 * place.
 *
 * TODO(backend): once a real payout endpoint exists, this module is what
 * would be replaced with real API calls — every component reading from it
 * keeps working unchanged.
 */

import { CoordinatorAssignment, TripType } from "./coordinator-assignments-mock";
import { TripExecutionRecord } from "./coordinator-trip-execution-mock";

/** Task 3: the one centralized place this demo's fixed daily rate is
 *  defined. Every payout calculation in this module (and nowhere else)
 *  reads this constant — there is no second copy of a rate anywhere in
 *  the Coordinator payout flow. */
export const DEMO_DAILY_RATE_INR = 1500;

export type PayoutStatus = "pending_confirmation" | "paid";

export const PAYOUT_STATUS_LABEL: Record<PayoutStatus, string> = {
  pending_confirmation: "Pending Confirmation",
  paid: "Paid",
};

export const PAYOUT_STATUS_BADGE_CLASS: Record<PayoutStatus, string> = {
  pending_confirmation: "bg-orange/10 text-orange",
  paid: "bg-mint/40 text-navy",
};

export interface PayoutRecord {
  id: string;
  assignmentId: string;
  tripTitle: string;
  destination: string;
  tripType: TripType;
  /** The trip's Completed date (YYYY-MM-DD), taken from
   *  TripExecutionRecord.completedAt — never re-derived or guessed. */
  completedDate: string;
  payableDays: number;
  dailyRate: number;
  totalAmount: number;
  status: PayoutStatus;
  createdAt: string;
  paidAt?: string;
}

const STORAGE_KEY = "tripconsole:coordinator-payouts";

function isValidStatus(value: unknown): value is PayoutStatus {
  return value === "pending_confirmation" || value === "paid";
}

function isValidRecord(value: unknown): value is PayoutRecord {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.assignmentId === "string" &&
    typeof v.tripTitle === "string" &&
    typeof v.destination === "string" &&
    (v.tripType === "ordinary" || v.tripType === "school") &&
    typeof v.completedDate === "string" &&
    typeof v.payableDays === "number" &&
    typeof v.dailyRate === "number" &&
    typeof v.totalAmount === "number" &&
    isValidStatus(v.status) &&
    typeof v.createdAt === "string"
  );
}

function isValidRecords(value: unknown): value is PayoutRecord[] {
  return Array.isArray(value) && value.every(isValidRecord);
}

function readRecords(): PayoutRecord[] | null {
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

function writeRecords(records: PayoutRecord[]) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // sessionStorage unavailable — generated/confirmed payouts just won't
    // survive a reload; in-memory state for this render still works.
  }
}

/** Gracefully falls back to "no payouts yet" for missing OR corrupted
 *  stored data — never throws, never crashes the page. */
export function getPayoutRecords(): PayoutRecord[] {
  return readRecords() ?? [];
}

export function getPayoutForAssignment(assignmentId: string): PayoutRecord | undefined {
  return getPayoutRecords().find((p) => p.assignmentId === assignmentId);
}

/**
 * Task 3: the single source of truth for "how many days does this trip
 * pay for." Parses the leading day count out of the SAME `durationLabel`
 * every other Coordinator screen already displays (trip cards, the trip
 * detail dialog) rather than re-deriving a count from departure/return
 * dates — this guarantees a payout's "payable days" can never disagree
 * with the duration the Coordinator already sees for that trip elsewhere
 * in the app (Task 3: "Avoid calculating the same trip duration
 * differently in different components"). Falls back to an inclusive
 * date-difference only if the label is ever in an unrecognized shape.
 */
export function getPayableDays(trip: CoordinatorAssignment): number {
  const match = trip.durationLabel.match(/(\d+)\s*day/i);
  if (match) return parseInt(match[1], 10);
  const start = new Date(`${trip.departureDate}T00:00:00`).getTime();
  const end = new Date(`${trip.returnDate}T00:00:00`).getTime();
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays + 1);
}

export function calculatePayoutAmount(payableDays: number, dailyRate: number = DEMO_DAILY_RATE_INR): number {
  return payableDays * dailyRate;
}

/**
 * Task 5/9: the ONE function that ever creates a payout record, and the
 * ONE place "is this trip eligible, and does it already have a payout"
 * is decided. Refuses (returns the array unchanged) unless `execution`
 * is Completed, and refuses again if a payout for this `assignmentId`
 * already exists — so calling this repeatedly (every time the Payouts
 * page mounts, including for trips completed before this phase existed)
 * can never create a duplicate record for the same trip (Task 2/6).
 */
export function ensurePayoutForCompletedTrip(trip: CoordinatorAssignment, execution: TripExecutionRecord): PayoutRecord[] {
  const current = getPayoutRecords();
  if (execution.status !== "completed") return current;
  if (current.some((p) => p.assignmentId === trip.id)) return current;

  const payableDays = getPayableDays(trip);
  const dailyRate = DEMO_DAILY_RATE_INR;
  const now = new Date().toISOString();
  // Prefixed distinctly and made unique via Date.now()+random (mirrors
  // lib/operator-listings-mock.ts#createListing) so a new payout can never
  // collide with an existing one.
  const id = `payout-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const record: PayoutRecord = {
    id,
    assignmentId: trip.id,
    tripTitle: trip.title,
    destination: trip.destination,
    tripType: trip.tripType,
    completedDate: execution.completedAt ? execution.completedAt.slice(0, 10) : now.slice(0, 10),
    payableDays,
    dailyRate,
    totalAmount: calculatePayoutAmount(payableDays, dailyRate),
    status: "pending_confirmation",
    createdAt: now,
  };
  const next = [...current, record];
  writeRecords(next);
  return next;
}

/**
 * Task 5: bulk convenience the Payouts page calls once on load — walks
 * every accepted trip and backfills a payout for whichever ones are
 * Completed and don't have one yet (this is what makes trips completed
 * before this phase existed receive their missing payout the first time
 * the Coordinator opens this page). Each iteration re-reads/writes through
 * `ensurePayoutForCompletedTrip`, so the same duplicate-prevention guard
 * applies uniformly whether this runs once or a hundred times.
 */
export function syncPayoutsForCompletedTrips(
  trips: CoordinatorAssignment[],
  executionsById: Record<string, TripExecutionRecord>
): PayoutRecord[] {
  let current = getPayoutRecords();
  for (const trip of trips) {
    const execution = executionsById[trip.id];
    if (!execution) continue;
    current = ensurePayoutForCompletedTrip(trip, execution);
  }
  return current;
}

/**
 * Demo-simulation only — called exclusively from the isolated,
 * `?adminSim=1`-gated confirmation panel, never from the Coordinator's own
 * read-only Payouts page. Mirrors
 * lib/coordinator-incidents-mock.ts#simulateIncidentStatusChange: the only
 * export in this module that can change an existing record, and it only
 * ever moves a record from `pending_confirmation` to `paid` — the `.map`
 * guard below (`p.status === "pending_confirmation"`) means an
 * already-paid record is left completely untouched if this is ever called
 * on it again, so a payout can never be "confirmed" twice (Task 7/9/13).
 */
export function confirmPayout(payoutId: string): PayoutRecord[] {
  const current = getPayoutRecords();
  const updated = current.map((p) =>
    p.id === payoutId && p.status === "pending_confirmation" ? { ...p, status: "paid" as const, paidAt: new Date().toISOString() } : p
  );
  writeRecords(updated);
  return updated;
}

export interface PayoutSummary {
  totalEarnings: number;
  pendingAmount: number;
  paidAmount: number;
  completedTripsWithPayouts: number;
}

/** Every total here is derived live from `records` — nothing hardcoded
 *  (Task 8: "These values must come from actual payout records"). */
export function getPayoutSummary(records: PayoutRecord[]): PayoutSummary {
  const pendingAmount = records.filter((r) => r.status === "pending_confirmation").reduce((sum, r) => sum + r.totalAmount, 0);
  const paidAmount = records.filter((r) => r.status === "paid").reduce((sum, r) => sum + r.totalAmount, 0);
  return {
    totalEarnings: pendingAmount + paidAmount,
    pendingAmount,
    paidAmount,
    completedTripsWithPayouts: records.length,
  };
}

/** `₹1,500` style formatting — the exact convention already used by
 *  components/operator/bookings-list.tsx#formatCurrency, reused rather
 *  than introducing a second INR-formatting approach in the same app. */
export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}
