/**
 * Single read path for "this user's trips" on the dashboard and My Trips —
 * combines the /plan draft (lib/plan/trip-draft.tsx) and the booking
 * requests service layer (lib/plan/api-mock.ts) into one list, scoped to
 * one user the same way both of those already are. Trips submitted from the
 * /trips/create builder live in the backend; lib/submitted-trips.ts loads
 * them as the same rows and the pages put the two together. Replaces the old
 * lib/user-trips.ts (legacy /trips/create model) as the dashboard/My
 * Trips data source — that file is untouched and still backs the legacy
 * builder, but nothing here reads from it except the explicit `?demo=1`
 * escape hatch below, which still uses its MOCK_TRIPS dataset so the
 * product can still be demoed with populated-looking data.
 */

import { getPlace } from "./data";
import { listRequestsForUserSync } from "./api-mock";
import type { TripRequest } from "./api";
import { readDraftForUser } from "./trip-draft";
import { TRIP_TYPE_LABELS, type TripDraft, type TripType } from "./types";
import { MOCK_TRIPS, type Trip as LegacyTrip, type TripStatus as LegacyTripStatus } from "@/lib/mock-trips";
import type { SessionUser } from "@/lib/auth-context";

export type PlanTripGroupState =
  | "draft"
  | "changes_requested"
  | "under_review"
  | "approved"
  | "waiting_for_partners"
  | "ready_to_pay"
  | "confirmed"
  | "completed"
  | "cancelled";

export const GROUP_STATE_ORDER: PlanTripGroupState[] = [
  "changes_requested",
  "draft",
  "under_review",
  "approved",
  "waiting_for_partners",
  "ready_to_pay",
  "confirmed",
  "completed",
  "cancelled",
];

export const GROUP_STATE_LABELS: Record<PlanTripGroupState, string> = {
  draft: "Draft",
  changes_requested: "Changes requested",
  under_review: "Waiting for approval",
  approved: "Approved",
  waiting_for_partners: "Waiting for partners",
  ready_to_pay: "Ready to pay",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

export interface PlanTripRow {
  id: string;
  /** "submitted": a trip submitted to the backend (lib/submitted-trips.ts). */
  kind: "draft" | "request" | "submitted";
  groupState: PlanTripGroupState;
  title: string;
  startDate: string | null;
  endDate: string | null;
  groupSize: number;
  /** Total of the itemised estimate / request — null for a draft, which
   *  has no committed services to price yet. */
  amount: number | null;
  advanceAmount: number | null;
  advanceDueAt: string | null;
  /** Where clicking the row itself goes — requirement: drafts to
   *  /plan/cart, requests to /plan/requests/[id]. */
  href: string;
  actionLabel: string;
  actionHref: string;
}

function tripTitle(cart: string[], tripType: TripType | null): string {
  if (cart.length > 0) {
    const first = getPlace(cart[0]);
    const last = getPlace(cart[cart.length - 1]);
    if (first && last) return first.id === last.id ? first.name : `${first.name} to ${last.name}`;
    if (first) return first.name;
  }
  return tripType ? TRIP_TYPE_LABELS[tripType] : "Trip";
}

function draftToRow(draft: TripDraft): PlanTripRow {
  return {
    id: "draft",
    kind: "draft",
    groupState: "draft",
    title: tripTitle(draft.cart, draft.tripType),
    startDate: draft.startDate,
    endDate: draft.endDate,
    groupSize: draft.group.total,
    amount: null,
    advanceAmount: null,
    advanceDueAt: null,
    href: "/plan/cart",
    actionLabel: "Continue planning",
    actionHref: "/plan/cart",
  };
}

function isPastDate(dateIso: string | null): boolean {
  if (!dateIso) return false;
  return new Date(`${dateIso}T00:00:00`).getTime() < Date.now();
}

function mapRequestGroupState(request: TripRequest): PlanTripGroupState {
  const { status } = request;
  if (status === "submitted" || status === "awaiting_partners") return "waiting_for_partners";
  if (status === "ready_to_pay") return "ready_to_pay";
  if (status === "cancelled" || status === "expired") return "cancelled";
  // "advance_paid" and "confirmed" both read as Confirmed to a traveller —
  // unless the trip's own end date has already passed, in which case it
  // reads as Completed instead (same "derive from dates" rule as the old
  // lib/user-trips.ts used for the legacy model).
  return isPastDate(request.draftSnapshot.endDate) ? "completed" : "confirmed";
}

function actionFor(groupState: PlanTripGroupState, requestId: string): { label: string; href: string } {
  switch (groupState) {
    case "ready_to_pay":
      return { label: "Pay advance", href: `/plan/requests/${requestId}/pay` };
    case "confirmed":
      return { label: "Manage", href: `/plan/requests/${requestId}/manage` };
    default:
      return { label: "View status", href: `/plan/requests/${requestId}` };
  }
}

function requestToRow(request: TripRequest): PlanTripRow {
  const groupState = mapRequestGroupState(request);
  const action = actionFor(groupState, request.id);
  return {
    id: request.id,
    kind: "request",
    groupState,
    title: tripTitle(request.draftSnapshot.cart, request.draftSnapshot.tripType),
    startDate: request.draftSnapshot.startDate,
    endDate: request.draftSnapshot.endDate,
    groupSize: request.draftSnapshot.group.total,
    amount: request.items.reduce((sum, item) => sum + item.amount, 0),
    advanceAmount: request.advanceAmount,
    advanceDueAt: request.advanceDueAt,
    href: `/plan/requests/${request.id}`,
    actionLabel: action.label,
    actionHref: action.href,
  };
}

const DEMO_GROUP_STATE: Record<LegacyTripStatus, PlanTripGroupState> = {
  draft: "draft",
  submitted: "waiting_for_partners",
  verified: "ready_to_pay",
  paid: "confirmed",
  complete: "completed",
};

function demoRow(trip: LegacyTrip): PlanTripRow {
  const groupState = DEMO_GROUP_STATE[trip.status];
  const amount = trip.amountSettled ?? trip.invoiceAmount ?? trip.estimatedTotal ?? null;
  const href = groupState === "draft" ? "/plan/cart" : "/plan/requests";
  const action =
    groupState === "ready_to_pay"
      ? { label: "Pay advance", href }
      : groupState === "confirmed"
        ? { label: "Manage", href }
        : groupState === "draft"
          ? { label: "Continue planning", href }
          : { label: "View status", href };
  return {
    id: trip.id,
    kind: "request",
    groupState,
    title: trip.name,
    startDate: trip.startDate,
    endDate: trip.endDate,
    groupSize: trip.travelers,
    amount,
    // Demo rows get a plausible advance + deadline for "ready_to_pay" so
    // the countdown UI has something real to show during a demo.
    advanceAmount: groupState === "ready_to_pay" && amount ? Math.round(amount * 0.3) : null,
    advanceDueAt: groupState === "ready_to_pay" ? new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString() : null,
    href,
    actionLabel: action.label,
    actionHref: action.href,
  };
}

/** The single read path for a user's trips — see this file's header
 *  comment. `{ demo: true }` (wired to `?demo=1`) returns the old
 *  MOCK_TRIPS dataset reshaped into the same row type, for presentations;
 *  every other caller only ever sees this account's own real data (an
 *  empty list for a brand-new account, never another account's). */
export function getTripsForUser(user: SessionUser | null, options?: { demo?: boolean }): PlanTripRow[] {
  if (options?.demo) return MOCK_TRIPS.map(demoRow);
  if (!user) return [];

  const rows: PlanTripRow[] = [];
  const draft = readDraftForUser(user.userId);
  if (draft.cart.length > 0) rows.push(draftToRow(draft));

  for (const request of listRequestsForUserSync(user.userId)) {
    rows.push(requestToRow(request));
  }

  return rows;
}

export interface PlanTripStats {
  total: number;
  upcoming: number;
  pendingPayments: number;
}

/** "trips / upcoming / pending payments" — the numbers shown in the
 *  dashboard and My Trips stats strip, always derived from the same rows
 *  the lists below it render (never a separately-fetched figure). */
export function getTripStats(rows: PlanTripRow[]): PlanTripStats {
  const upcoming = rows.filter(
    (r) =>
      r.groupState !== "draft" &&
      r.groupState !== "changes_requested" &&
      r.groupState !== "cancelled" &&
      r.groupState !== "completed" &&
      r.startDate !== null &&
      !isPastDate(r.startDate)
  ).length;
  const pendingPayments = rows.filter((r) => r.groupState === "ready_to_pay").length;
  return { total: rows.length, upcoming, pendingPayments };
}

/** Rows grouped and ordered the way the UI renders them — only the states
 *  that actually have trips, in GROUP_STATE_ORDER. */
export function groupTripRows(rows: PlanTripRow[]): { state: PlanTripGroupState; rows: PlanTripRow[] }[] {
  return GROUP_STATE_ORDER.map((state) => ({ state, rows: rows.filter((r) => r.groupState === state) })).filter(
    (group) => group.rows.length > 0
  );
}

/** The dashboard hero's "Continue where you left off" card — only the
 *  in-progress /plan draft counts (never a submitted request, which has
 *  its own status page already). */
export function getDraftRow(rows: PlanTripRow[]): PlanTripRow | null {
  return rows.find((r) => r.kind === "draft") ?? null;
}

/** The hero's "next trip" fallback once there's no draft to resume — the
 *  soonest upcoming confirmed/ready-to-pay/waiting trip, or (everything is
 *  in the past) the most recently dated one, so the hero always has a real
 *  trip to show once the user has any non-draft rows at all. */
export function getNextTripRow(rows: PlanTripRow[]): PlanTripRow | null {
  const nonDraft = rows.filter((r) => r.kind !== "draft" && r.groupState !== "cancelled" && r.startDate !== null);
  if (nonDraft.length === 0) return null;
  const upcoming = nonDraft
    .filter((r) => !isPastDate(r.startDate))
    .sort((a, b) => a.startDate!.localeCompare(b.startDate!));
  if (upcoming.length > 0) return upcoming[0];
  return nonDraft.slice().sort((a, b) => b.startDate!.localeCompare(a.startDate!))[0];
}
