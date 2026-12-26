"use client";

/**
 * Demo inbox: requests made on the website reach the Admin Panel.
 *
 * Demo mode has no backend, so the website and the admin panel share
 * this localStorage record instead. Both have to be open in the same
 * browser (any tab). The website writes a request when something needs
 * an admin decision; the admin panel records the decision here; the
 * website reads the decision back the next time it loads that record.
 *
 * - "operator" / "coordinator": the registration of this browser's
 *   Operator or Field Coordinator account, with its documents.
 * - "listing": a listing an Operator submitted for review.
 * - "trip": an Organizer's trip waiting for cost verification.
 * - bookings: hotel, restaurant, vehicle, activity and KSRTC bookings,
 *   which are confirmed at payment; the admin can only view or cancel.
 *
 * TODO(backend): replace with the real endpoints once they exist.
 */

import { createBrowserStore } from "@/lib/admin/browser-store";

export type InboxKind = "operator" | "coordinator" | "listing" | "trip";
export type InboxStatus = "pending" | "approved" | "rejected" | "info_requested";

export interface InboxDocument {
  /** The website's own slot id, so the decision can be matched back. */
  key: string;
  name: string;
  required: boolean;
  /** When this copy was submitted; a resubmission is a new copy. Empty
   *  for a required document that hasn't been uploaded ("missing"). */
  submittedAt: string;
  status: "missing" | "submitted" | "approved" | "rejected";
  reason?: string;
}

export interface InboxDecision {
  status: Exclude<InboxStatus, "pending">;
  reason: string;
  byName: string;
  at: string;
  /** Trip changes only: the part of the trip the Organizer has to fix. */
  affectedSection?: TripSection;
}

export type TripSection = "vehicle" | "hotel" | "restaurant" | "activities" | "passengers";

export interface InboxRequest {
  /** "operator", "coordinator", "listing:<id>" or "trip:<id>". */
  id: string;
  kind: InboxKind;
  title: string;
  subtitle: string;
  submittedAt: string;
  status: InboxStatus;
  /** Shown to the admin as label → value. */
  details: [string, string][];
  documents: InboxDocument[];
  /** Trip requests: the cost snapshot this request is about. */
  snapshotId?: string;
  history: InboxDecision[];
  /** true for the sample requests below, which no website account owns. */
  sample?: boolean;
}

export type BookingKind = "hotel" | "restaurant" | "vehicle" | "activity" | "ksrtc";

export interface InboxBooking {
  reference: string;
  kind: BookingKind;
  title: string;
  location: string;
  /** The date the service is used, as the website shows it. */
  serviceDate: string;
  customer: string;
  contact: string;
  quantity: string;
  amount: number;
  createdAt: string;
  status: "confirmed" | "cancelled";
  cancelReason?: string;
  sample?: boolean;
}

interface InboxState {
  requests: InboxRequest[];
  bookings: InboxBooking[];
}

const SAMPLE_REQUESTS: InboxRequest[] = [
  {
    id: "listing:sample-1",
    kind: "listing",
    title: "Varkala Cliff Homestay (Demo)",
    subtitle: "Hotel · Varkala",
    submittedAt: "2026-12-15T09:10:00.000Z",
    status: "pending",
    details: [["Operator", "Cliffside Stays (Demo)"], ["Category", "Hotel"], ["Location", "North Cliff, Varkala"], ["Availability", "8 rooms"], ["Price", "₹2,800 per night"]],
    documents: [],
    history: [],
    sample: true,
  },
  {
    id: "listing:sample-2",
    kind: "listing",
    title: "Thrissur Pooram Coaches 35-seater (Demo)",
    subtitle: "Vehicle Provider · Thrissur",
    submittedAt: "2026-12-16T07:45:00.000Z",
    status: "pending",
    details: [["Operator", "Pooram Travels (Demo)"], ["Category", "Vehicle Provider"], ["Location", "Swaraj Round, Thrissur"], ["Availability", "35 seats, AC"], ["Price", "₹42 per km"]],
    documents: [],
    history: [],
    sample: true,
  },
  {
    id: "listing:sample-3",
    kind: "listing",
    title: "Vagamon Meadows Kitchen (Demo)",
    subtitle: "Restaurant · Vagamon",
    submittedAt: "2026-12-16T13:20:00.000Z",
    status: "pending",
    details: [["Operator", "Meadows Hospitality (Demo)"], ["Category", "Restaurant"], ["Location", "Pine Forest Road, Vagamon"], ["Availability", "Seats up to 60"], ["Price", "₹320 per person"]],
    documents: [],
    history: [],
    sample: true,
  },
  {
    id: "trip:sample-1",
    kind: "trip",
    title: "St. Mary's School Munnar Trip (Demo)",
    subtitle: "TC-DEMO-2041 · 42 travellers",
    submittedAt: "2026-12-16T10:00:00.000Z",
    status: "pending",
    details: [["Organizer", "St. Mary's School (Demo)"], ["Destinations", "Kochi → Munnar → Thekkady"], ["Dates", "12–15 Jan 2027"], ["Travellers", "42"], ["Cost snapshot", "₹3,86,400 (version 1)"]],
    documents: [],
    history: [],
    sample: true,
  },
  {
    id: "trip:sample-2",
    kind: "trip",
    title: "Kozhikode Family Reunion (Demo)",
    subtitle: "TC-DEMO-2042 · 18 travellers",
    submittedAt: "2026-12-17T08:30:00.000Z",
    status: "pending",
    details: [["Organizer", "Nair Family (Demo)"], ["Destinations", "Kozhikode → Wayanad"], ["Dates", "24–26 Dec 2026"], ["Travellers", "18"], ["Cost snapshot", "₹1,12,700 (version 1)"]],
    documents: [],
    history: [],
    sample: true,
  },
];

const SAMPLE_BOOKINGS: InboxBooking[] = [
  { reference: "HB-DEMO-1001", kind: "hotel", title: "Ashtamudi Lake Resort", location: "Kollam", serviceDate: "2026-12-27", customer: "Anu Thomas (Demo)", contact: "anu@demo.local", quantity: "2 rooms · 2 nights", amount: 18480, createdAt: "2026-12-15T11:00:00.000Z", status: "confirmed", sample: true },
  { reference: "RB-DEMO-1002", kind: "restaurant", title: "Paragon Heritage Kitchen", location: "Kozhikode", serviceDate: "2026-12-24", customer: "Rahul Menon (Demo)", contact: "rahul@demo.local", quantity: "12 guests", amount: 7320, createdAt: "2026-12-16T09:30:00.000Z", status: "confirmed", sample: true },
  { reference: "VB-DEMO-1003", kind: "vehicle", title: "Tempo Traveller 17-seater", location: "Kochi → Munnar", serviceDate: "2026-12-29", customer: "Sneha Pillai (Demo)", contact: "sneha@demo.local", quantity: "15 passengers", amount: 14250, createdAt: "2026-12-16T15:10:00.000Z", status: "confirmed", sample: true },
  { reference: "AB-DEMO-1004", kind: "activity", title: "Periyar Bamboo Rafting", location: "Thekkady", serviceDate: "2026-12-30", customer: "Arjun Das (Demo)", contact: "arjun@demo.local", quantity: "6 participants", amount: 12600, createdAt: "2026-12-17T07:00:00.000Z", status: "confirmed", sample: true },
];

const store = createBrowserStore<InboxState>({
  key: "tripconsole:demo-inbox",
  storage: "local",
  fallback: { requests: SAMPLE_REQUESTS, bookings: SAMPLE_BOOKINGS },
});

export const useDemoInbox = store.useValue;

export function getInboxRequest(id: string): InboxRequest | undefined {
  return store.get().requests.find((r) => r.id === id);
}

/**
 * Adds or refreshes a request from the website. It goes back to
 * "pending" when it has no documents (a listing or trip resubmitted) or a
 * document is waiting; decisions on documents that were not resubmitted
 * are kept.
 */
export function submitInboxRequest(input: Omit<InboxRequest, "status" | "history" | "submittedAt"> & { submittedAt?: string }) {
  const state = store.get();
  const existing = state.requests.find((r) => r.id === input.id);
  const documents = input.documents.map((doc) => {
    const old = existing?.documents.find((d) => d.key === doc.key && d.submittedAt === doc.submittedAt);
    return old ?? doc;
  });
  const waiting = documents.length === 0 || documents.some((d) => d.status === "submitted");
  const request: InboxRequest = {
    ...input,
    documents,
    submittedAt: input.submittedAt ?? new Date().toISOString(),
    status: waiting ? "pending" : existing?.status ?? "pending",
    history: existing?.history ?? [],
  };
  store.set({ ...state, requests: [request, ...state.requests.filter((r) => r.id !== input.id)] });
}

/** Admin decision. `approvedDocuments` lists document keys the admin
 *  checked; for "info_requested" the unchecked submitted ones are
 *  rejected, for "rejected" all submitted ones are, for "approved" none. */
export function decideInboxRequest(id: string, decision: InboxDecision, approvedDocuments: string[] = []) {
  const state = store.get();
  const requests = state.requests.map((r) => {
    if (r.id !== id) return r;
    const documents = r.documents.map((d): InboxDocument => {
      if (d.status !== "submitted") return d;
      const approve = decision.status === "approved" || (decision.status === "info_requested" && approvedDocuments.includes(d.key));
      return approve ? { ...d, status: "approved", reason: undefined } : { ...d, status: "rejected", reason: decision.reason };
    });
    return { ...r, documents, status: decision.status, history: [...r.history, decision] };
  });
  store.set({ ...state, requests });
}

export function recordInboxBooking(booking: Omit<InboxBooking, "status" | "createdAt">) {
  const state = store.get();
  if (state.bookings.some((b) => b.reference === booking.reference)) return;
  store.set({ ...state, bookings: [{ ...booking, status: "confirmed", createdAt: new Date().toISOString() }, ...state.bookings] });
}

export function cancelInboxBooking(reference: string, reason: string) {
  const state = store.get();
  store.set({
    ...state,
    bookings: state.bookings.map((b) => (b.reference === reference ? { ...b, status: "cancelled", cancelReason: reason } : b)),
  });
}

export function getInboxBooking(reference: string): InboxBooking | undefined {
  return store.get().bookings.find((b) => b.reference === reference);
}

export function formatInr(amount: number) {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}
