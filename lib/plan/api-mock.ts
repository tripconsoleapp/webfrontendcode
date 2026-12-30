"use client";

/**
 * Mock implementation of TripRequestApi (lib/plan/api.ts), backed by
 * localStorage. All requests — across every user — live under one key so
 * the /partner-demo/requests screen can list every request in this
 * browser without knowing every userId in advance; listRequestsForUser()
 * simply filters by the `userId` field already on each record. This
 * matches how a real backend would work (one requests table, scoped by a
 * userId column), just without a server.
 */

import { useMemo } from "react";
import { useAuth } from "@/lib/auth-context";
import { getActivity, getStay, getVehicle } from "./data";
import { getEffectiveItinerary } from "./itinerary";
import { earlyArrivalEstimate, defaultDayMealPlan, mealsCost, stayNightCost, suggestVehiclePlan, vehicleCost } from "./services";
import type { RequestItem, RequestItemStatus, TripRequest, TripRequestApi } from "./api";
import type { GroupComposition, TripDraft } from "./types";

const STORAGE_KEY = "tripconsole:plan-requests";
const ADVANCE_FRACTION = 0.3;
const ADVANCE_WINDOW_HOURS = 12;
const PAYMENT_PROCESSING_MS = 1200;

/** Meals aren't booked against a named restaurant yet — lib/plan/data/meals.json
 *  is a flat rate card, not a restaurant catalog — so every meal line item
 *  is pooled under this one partner until individual restaurants are
 *  onboarded. See lib/plan/data/partners.json and lib/plan/revenue.ts. */
const MEALS_POOL_PARTNER_ID = "partner-restaurant-partners";

function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface RequestStore {
  requests: TripRequest[];
}

function readStoreRaw(): RequestStore {
  if (typeof window === "undefined") return { requests: [] };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { requests: [] };
    const parsed = JSON.parse(raw) as Partial<RequestStore>;
    return { requests: Array.isArray(parsed.requests) ? parsed.requests : [] };
  } catch {
    return { requests: [] };
  }
}

function writeStore(store: RequestStore) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // localStorage unavailable — the request simply won't survive a reload.
  }
}

/** A "ready_to_pay" request whose 12-hour window has passed becomes
 *  "expired" the next time anything reads it — no background timer
 *  needed, and every reader (including /partner-demo) sees it the same way. */
function applyExpiry(request: TripRequest): TripRequest {
  if (
    request.status === "ready_to_pay" &&
    request.advanceDueAt &&
    new Date(request.advanceDueAt).getTime() < Date.now()
  ) {
    return { ...request, status: "expired" };
  }
  return request;
}

function readStore(): RequestStore {
  const store = readStoreRaw();
  let changed = false;
  const requests = store.requests.map((r) => {
    const expired = applyExpiry(r);
    if (expired !== r) changed = true;
    return expired;
  });
  if (changed) writeStore({ requests });
  return { requests };
}

function findOrThrow(requests: TripRequest[], id: string): TripRequest {
  const request = requests.find((r) => r.id === id);
  if (!request) throw new Error(`No such request: ${id}`);
  return request;
}

/** Builds the request's item list from the draft's chosen services —
 *  mirrors lib/plan/estimate.ts's own line items so the amount a traveller
 *  saw on /plan/estimate is exactly what the request records. */
function buildItems(draft: TripDraft): RequestItem[] {
  const itinerary = getEffectiveItinerary(draft);
  if (!itinerary) return [];
  const group = draft.group;
  const items: RequestItem[] = [];

  for (const night of draft.services.stays) {
    if (!night.stayId || !night.roomPlan) continue;
    const stay = getStay(night.stayId);
    if (!stay) continue;
    let amount = stayNightCost(stay, night.roomPlan, group);
    if (night.earlyArrival) amount += earlyArrivalEstimate(stay, night.roomPlan);
    items.push({
      id: genId("item"),
      kind: "stay",
      label: `Night ${night.nightIndex + 1} — ${stay.name}`,
      partnerId: stay.partnerId,
      amount,
      status: "pending",
      note: "",
    });
  }

  const tripDays = itinerary.days.length;
  const haltNights = itinerary.nights.filter((n) => n.type === "stay" || n.type === "overnight").length;
  const vehicleSelections =
    draft.services.vehicles.length > 0
      ? draft.services.vehicles
      : suggestVehiclePlan(group.total, itinerary.totalKm, tripDays, haltNights).selections;
  for (const sel of vehicleSelections) {
    if (sel.count <= 0) continue;
    const vehicle = getVehicle(sel.vehicleId);
    if (!vehicle) continue;
    items.push({
      id: genId("item"),
      kind: "vehicle",
      label: sel.count > 1 ? `${sel.count}× ${vehicle.name}` : vehicle.name,
      partnerId: vehicle.partnerId,
      amount: vehicleCost(vehicle, itinerary.totalKm, tripDays, haltNights) * sel.count,
      status: "pending",
      note: "",
    });
  }

  const mealDays = itinerary.days.map((day) => draft.services.meals.find((m) => m.dayIndex === day.dayIndex) ?? defaultDayMealPlan(day.dayIndex));
  const totalMealsCost = mealsCost(mealDays, group.total);
  if (totalMealsCost > 0) {
    items.push({
      id: genId("item"),
      kind: "meals",
      label: "Meals, all selected days",
      partnerId: MEALS_POOL_PARTNER_ID,
      amount: totalMealsCost,
      status: "pending",
      note: "",
    });
  }

  for (const activityId of draft.services.activities) {
    const activity = getActivity(activityId);
    if (!activity) continue;
    items.push({
      id: genId("item"),
      kind: "activity",
      label: activity.name,
      partnerId: activity.partnerId,
      amount: activity.perHeadPrice * group.total,
      status: "pending",
      note: "",
    });
  }

  return items;
}

function itemsTotal(items: RequestItem[]): number {
  return items.reduce((sum, item) => sum + item.amount, 0);
}

/** The advance follows the items until it's paid — after that it stays the
 *  amount the traveller actually paid. */
function advanceFor(request: TripRequest, items: RequestItem[]): number {
  return request.paidAt ? request.advanceAmount : Math.round(itemsTotal(items) * ADVANCE_FRACTION);
}

/** Redistributes a new total headcount across boys/girls/staff in the same
 *  proportion as the original group, nudging the last non-empty category
 *  to absorb any rounding so the parts always sum to exactly `newTotal`.
 *  changeGroupSize() only receives a total (no breakdown), so this is the
 *  least-surprising way to keep the categories that were actually in use.
 *  Exported so the manage page can preview the same recompute locally,
 *  before the traveller commits to applying it. */
export function scaleGroup(group: GroupComposition, newTotal: number): GroupComposition {
  if (group.total <= 0) return { total: newTotal, boys: 0, girls: newTotal, staff: 0 };
  const scale = newTotal / group.total;
  const boys = Math.round(group.boys * scale);
  const girls = Math.round(group.girls * scale);
  let staff = Math.round(group.staff * scale);
  staff += newTotal - (boys + girls + staff);
  return { total: newTotal, boys, girls, staff: Math.max(0, staff) };
}

/** Only advances past "awaiting_partners" once every item has been
 *  explicitly confirmed — a single declined item holds the whole request
 *  back, by design (see "Choose another" in the status page). */
function maybeAdvanceToReadyToPay(request: TripRequest): TripRequest {
  if (request.status !== "submitted" && request.status !== "awaiting_partners") return request;
  const allConfirmed = request.items.length > 0 && request.items.every((i) => i.status === "confirmed");
  if (!allConfirmed) return request;
  const advanceDueAt = new Date(Date.now() + ADVANCE_WINDOW_HOURS * 60 * 60 * 1000).toISOString();
  return { ...request, status: "ready_to_pay", advanceDueAt };
}

export function createMockTripRequestApi(userId: string): TripRequestApi {
  return {
    async submitRequest(draft: TripDraft): Promise<TripRequest> {
      await delay(250);
      const items = buildItems(draft);
      const total = itemsTotal(items);
      const quoteValidUntil =
        draft.estimateGeneratedAt != null
          ? new Date(new Date(draft.estimateGeneratedAt).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
          : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

      const request: TripRequest = {
        id: genId("req"),
        userId,
        draftSnapshot: draft,
        // Items already exist the moment the request is created, so a
        // partner is immediately "awaiting" to act on them — see this
        // file's header comment and api.ts's RequestStatus doc comment.
        status: "awaiting_partners",
        items,
        advanceAmount: Math.round(total * ADVANCE_FRACTION),
        advanceDueAt: null,
        paidAt: null,
        createdAt: new Date().toISOString(),
        quoteValidUntil,
      };

      const store = readStore();
      store.requests.push(request);
      writeStore(store);
      return request;
    },

    async getRequest(id: string): Promise<TripRequest | null> {
      await delay(150);
      const store = readStore();
      return store.requests.find((r) => r.id === id) ?? null;
    },

    async listRequestsForUser(forUserId: string): Promise<TripRequest[]> {
      await delay(150);
      const store = readStore();
      return store.requests
        .filter((r) => r.userId === forUserId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    async confirmItem(requestId: string, itemId: string, status: Extract<RequestItemStatus, "confirmed" | "declined">, note: string): Promise<TripRequest> {
      await delay(250);
      const store = readStore();
      let request = findOrThrow(store.requests, requestId);
      request = {
        ...request,
        items: request.items.map((item) => (item.id === itemId ? { ...item, status, note } : item)),
      };
      request = maybeAdvanceToReadyToPay(request);
      store.requests = store.requests.map((r) => (r.id === requestId ? request : r));
      writeStore(store);
      return request;
    },

    async recordAdvancePayment(requestId: string, amount: number, reference: string): Promise<TripRequest> {
      await delay(250);
      const store = readStore();
      let request = findOrThrow(store.requests, requestId);
      request = { ...request, status: "advance_paid", paidAt: new Date().toISOString() };
      store.requests = store.requests.map((r) => (r.id === requestId ? request : r));
      writeStore(store);

      // Simulates the payment gateway's own confirmation step completing
      // a moment later — see api.ts's doc comment on the three payment
      // types this will eventually map to (TRIP_ADVANCE here).
      await delay(PAYMENT_PROCESSING_MS);
      const store2 = readStore();
      let confirmed = findOrThrow(store2.requests, requestId);
      confirmed = { ...confirmed, status: "confirmed" };
      store2.requests = store2.requests.map((r) => (r.id === requestId ? confirmed : r));
      writeStore(store2);
      void amount;
      void reference;
      return confirmed;
    },

    async cancelItem(requestId: string, itemId: string): Promise<TripRequest> {
      await delay(250);
      const store = readStore();
      let request = findOrThrow(store.requests, requestId);
      const items = request.items.filter((item) => item.id !== itemId);
      // Cancelling the one declined or pending item can leave everything
      // else confirmed, so the request may now be ready to pay.
      request = maybeAdvanceToReadyToPay({ ...request, items, advanceAmount: advanceFor(request, items) });
      store.requests = store.requests.map((r) => (r.id === requestId ? request : r));
      writeStore(store);
      return request;
    },

    async changeGroupSize(requestId: string, newTotal: number): Promise<TripRequest> {
      await delay(250);
      const store = readStore();
      const request = findOrThrow(store.requests, requestId);
      const newDraft: TripDraft = { ...request.draftSnapshot, group: scaleGroup(request.draftSnapshot.group, newTotal) };
      // Rebuilds stay (room counts), vehicle, meal and activity amounts
      // from scratch against the new group — same selections, recomputed
      // pricing — then carries over each item's confirm/decline status and
      // note by matching kind+label, since the selections themselves (which
      // stay, which vehicles, which activities) don't change here.
      const freshItems = buildItems(newDraft);
      const items = freshItems.map((fresh) => {
        const previous = request.items.find((i) => i.kind === fresh.kind && i.label === fresh.label);
        return previous ? { ...fresh, status: previous.status, note: previous.note } : fresh;
      });
      const updated: TripRequest = {
        ...request,
        draftSnapshot: newDraft,
        items,
        advanceAmount: advanceFor(request, items),
      };
      store.requests = store.requests.map((r) => (r.id === requestId ? updated : r));
      writeStore(store);
      return updated;
    },
  };
}

/** Every /plan/requests* page gets its api instance through this hook —
 *  never by constructing createMockTripRequestApi() directly — so the
 *  eventual swap to a real NestJS-backed implementation is a one-line
 *  change here. */
export function useTripRequestApi(): TripRequestApi {
  const { user } = useAuth();
  const userId = user?.userId ?? "guest";
  return useMemo(() => createMockTripRequestApi(userId), [userId]);
}

/** For /partner-demo/requests only — reads every request in this browser,
 *  across all users, exactly as a real ops tool would query the backend
 *  with no userId filter. Not part of TripRequestApi since no traveller-
 *  facing page should ever list someone else's requests. */
export async function listAllRequests(): Promise<TripRequest[]> {
  await delay(150);
  const store = readStore();
  return store.requests.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/** Synchronous counterpart to listRequestsForUser, for non-React callers
 *  that read trips during render (lib/plan/trips.ts's dashboard
 *  aggregation) rather than through an async effect. Same per-user filter
 *  and expiry handling as the real API method — just without the
 *  artificial network delay, since this isn't simulating a request. */
export function listRequestsForUserSync(userId: string): TripRequest[] {
  const store = readStore();
  return store.requests
    .filter((r) => r.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
