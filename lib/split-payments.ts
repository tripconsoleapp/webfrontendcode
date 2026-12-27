"use client";

import { createBrowserStore } from "./admin/browser-store";
import { PaymentAttempt, PaymentMethod, TripRecord, Traveler } from "./listing-draft";
import { generateTransactionId, paymentMethodLabel, totalPaidAmount } from "./trip-operations";

/**
 * Split payments: the organizer turns the amount still due on a trip into
 * one payment link per traveller, each for that traveller's share.
 *
 * Like the registration share links, a collection lives in localStorage so
 * a link opened in another tab of the same browser can find it, and a
 * traveller's payment shows up live on the organizer's payment page. In
 * this demo no money moves: a "payment" only records which method was used.
 */

export type SplitMemberStatus = "pending" | "paid";

export interface SplitMember {
  id: string;
  name: string;
  phone: string | null;
  share: number;
  status: SplitMemberStatus;
  paidAt: string | null;
  methodLabel: string | null;
  transactionId: string | null;
}

export interface SplitCollection {
  token: string;
  tripId: string;
  tripName: string;
  reference: string | null;
  /** The approved cost snapshot the shares were worked out against. */
  snapshotId: string;
  amount: number;
  createdAt: string;
  /** Set once the trip is fully paid some other way: unpaid links stop
   *  taking money, so no one pays twice. */
  closedAt?: string | null;
  members: SplitMember[];
}

interface SplitState {
  collections: SplitCollection[];
}

const store = createBrowserStore<SplitState>({
  key: "tripconsole:split-payments",
  storage: "local",
  fallback: { collections: [] },
});

export function useSplitCollections(): SplitCollection[] {
  return store.useValue().collections;
}

export function getSplitCollection(token: string): SplitCollection | null {
  return store.get().collections.find((c) => c.token === token) ?? null;
}

/** The trip's collection for this snapshot, if one was generated. */
export function findTripCollection(collections: SplitCollection[], tripId: string, snapshotId: string | null): SplitCollection | null {
  if (!snapshotId) return null;
  return collections.find((c) => c.tripId === tripId && c.snapshotId === snapshotId) ?? null;
}

/** Splits `amount` evenly; the first few shares take any rupee left over,
 *  so the shares always add up to exactly `amount`. */
export function splitEvenly(amount: number, count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(amount / count);
  const extra = amount - base * count;
  return Array.from({ length: count }, (_, i) => base + (i < extra ? 1 : 0));
}

/** Everyone on the roster, then numbered places up to the trip's size, so
 *  a link can go out even before every traveller has registered. */
export function splitPayers(travelers: Traveler[], expectedCount: number): { name: string; phone: string | null }[] {
  const payers = travelers.map((t) => ({ name: t.name, phone: t.phone }));
  for (let i = payers.length; i < expectedCount; i++) payers.push({ name: `Traveller ${i + 1}`, phone: null });
  return payers;
}

function randomId(prefix: string) {
  return `${prefix}${Math.random().toString(36).slice(2, 10)}`;
}

export function createSplitCollection(params: {
  tripId: string;
  tripName: string;
  reference: string | null;
  snapshotId: string;
  amount: number;
  payers: { name: string; phone: string | null }[];
}): SplitCollection {
  const shares = splitEvenly(params.amount, params.payers.length);
  const collection: SplitCollection = {
    token: randomId("sp_"),
    tripId: params.tripId,
    tripName: params.tripName,
    reference: params.reference,
    snapshotId: params.snapshotId,
    amount: params.amount,
    createdAt: new Date().toISOString(),
    members: params.payers.map((p, i) => ({
      id: randomId("m_"),
      name: p.name,
      phone: p.phone,
      share: shares[i],
      status: "pending",
      paidAt: null,
      methodLabel: null,
      transactionId: null,
    })),
  };
  const others = store.get().collections.filter((c) => !(c.tripId === params.tripId && c.snapshotId === params.snapshotId));
  store.set({ collections: [collection, ...others] });
  return collection;
}

/** Records one traveller's share as paid. Paying twice does nothing. */
export function paySplitShare(token: string, memberId: string, method: PaymentMethod, cardLast4?: string): SplitMember | null {
  const state = store.get();
  const collection = state.collections.find((c) => c.token === token);
  const member = collection?.members.find((m) => m.id === memberId);
  if (!collection || !member) return null;
  if (member.status === "paid" || collection.closedAt) return member;
  const paid: SplitMember = {
    ...member,
    status: "paid",
    paidAt: new Date().toISOString(),
    methodLabel: method === "card" ? `${paymentMethodLabel(method)} ending in ${cardLast4 || "0000"}` : paymentMethodLabel(method),
    transactionId: generateTransactionId(),
  };
  store.set({
    collections: state.collections.map((c) =>
      c.token === token ? { ...c, members: c.members.map((m) => (m.id === memberId ? paid : m)) } : c
    ),
  });
  return paid;
}

/** Stops the unpaid links of a collection from taking payments. */
export function closeSplitCollection(token: string) {
  const state = store.get();
  if (!state.collections.some((c) => c.token === token && !c.closedAt)) return;
  store.set({
    collections: state.collections.map((c) => (c.token === token ? { ...c, closedAt: new Date().toISOString() } : c)),
  });
}

export function splitProgress(collection: SplitCollection) {
  const paid = collection.members.filter((m) => m.status === "paid");
  return {
    paidCount: paid.length,
    total: collection.members.length,
    collected: paid.reduce((sum, m) => sum + m.share, 0),
  };
}

export function splitPayUrl(origin: string, token: string, memberId: string) {
  return `${origin}/pay/${token}?m=${memberId}`;
}

/** WhatsApp wants the number as digits only; Indian 10-digit numbers get
 *  the country code. */
export function whatsappNumber(phone: string | null): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

/**
 * Adds every paid share to the trip's payment ledger as its own attempt
 * (`split_<memberId>`), so the trip's payment status, history and receipt
 * all count it. Returns null when there is nothing new to add.
 */
export function withSplitPayments(record: TripRecord, collections: SplitCollection[], approvedTotal: number): TripRecord | null {
  const known = new Set(record.payment.attempts.map((a) => a.id));
  const added: PaymentAttempt[] = [];
  for (const c of collections) {
    if (c.tripId !== record.id) continue;
    for (const m of c.members) {
      const id = `split_${m.id}`;
      if (m.status !== "paid" || known.has(id)) continue;
      added.push({
        id,
        snapshotId: c.snapshotId,
        paymentPlanId: c.token,
        type: "split",
        amount: m.share,
        method: "upi",
        methodLabel: `${m.methodLabel ?? "Paid"} · ${m.name}`,
        status: "succeeded",
        transactionId: m.transactionId,
        createdAt: m.paidAt ?? new Date().toISOString(),
      });
    }
  }
  if (added.length === 0) return null;
  const attempts = [...record.payment.attempts, ...added];
  const fullyPaid = approvedTotal > 0 && totalPaidAmount(attempts) >= approvedTotal;
  return {
    ...record,
    status: fullyPaid && record.status === "verified" ? "paid" : record.status,
    payment: { ...record.payment, attempts },
  };
}
