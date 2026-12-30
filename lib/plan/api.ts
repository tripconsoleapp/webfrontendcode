/**
 * Booking-request service layer for the /plan module.
 *
 * There is no backend for this flow yet. Every page below imports only the
 * TripRequestApi *interface* from this file and gets an implementation via
 * useTripRequestApi() (lib/plan/api-mock.ts) — never lib/plan/api-mock.ts
 * directly. Swapping in the real NestJS client later means writing one more
 * file that implements TripRequestApi and changing what useTripRequestApi()
 * constructs; no page changes.
 *
 * Expected NestJS endpoints this interface will map to (none exist yet):
 *   submitRequest(draft)                          -> POST   /plan-requests
 *   getRequest(id)                                -> GET    /plan-requests/:id
 *   listRequestsForUser(userId)                   -> GET    /plan-requests?userId=:userId
 *   confirmItem(requestId, itemId, status, note)  -> PATCH  /plan-requests/:id/items/:itemId   { status, note }
 *   recordAdvancePayment(requestId, amount, ref)  -> POST   /plan-requests/:id/payments        { amount, reference, type: "TRIP_ADVANCE" }
 *   cancelItem(requestId, itemId)                 -> DELETE /plan-requests/:id/items/:itemId
 *   changeGroupSize(requestId, newTotal)           -> PATCH  /plan-requests/:id/group-size       { newTotal }
 */

import type { TripDraft } from "./types";

export type RequestItemKind = "stay" | "vehicle" | "meals" | "activity";
export type RequestItemStatus = "pending" | "confirmed" | "declined";

export interface RequestItem {
  id: string;
  kind: RequestItemKind;
  label: string;
  partnerId: string | null;
  amount: number;
  status: RequestItemStatus;
  note: string;
}

/** The 5 steps a request moves through in order, plus two terminal
 *  exception states ("cancelled", "expired") that can interrupt it at any
 *  point from "ready_to_pay" onward. */
export type RequestStatus =
  | "submitted"
  | "awaiting_partners"
  | "ready_to_pay"
  | "advance_paid"
  | "confirmed"
  | "cancelled"
  | "expired";

export interface TripRequest {
  id: string;
  userId: string;
  draftSnapshot: TripDraft;
  status: RequestStatus;
  items: RequestItem[];
  /** 30% of the current items' total, rounded. Fixed once it has been paid. */
  advanceAmount: number;
  /** Set once status reaches "ready_to_pay" — 12 hours from that moment. */
  advanceDueAt: string | null;
  paidAt: string | null;
  createdAt: string;
  /** Carried over from the draft's own 7-day estimate validity window. */
  quoteValidUntil: string;
}

export interface TripRequestApi {
  submitRequest(draft: TripDraft): Promise<TripRequest>;
  getRequest(id: string): Promise<TripRequest | null>;
  listRequestsForUser(userId: string): Promise<TripRequest[]>;
  confirmItem(requestId: string, itemId: string, status: "confirmed" | "declined", note: string): Promise<TripRequest>;
  recordAdvancePayment(requestId: string, amount: number, reference: string): Promise<TripRequest>;
  cancelItem(requestId: string, itemId: string): Promise<TripRequest>;
  changeGroupSize(requestId: string, newTotal: number): Promise<TripRequest>;
}
