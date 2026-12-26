"use client";

/**
 * Operator listings/bookings — demo data, following the exact convention
 * already used everywhere else in this app for a feature with no real
 * backend yet (lib/mock-trips.ts, lib/mock-hotel-catalog.ts,
 * lib/mock-templates.ts, …): one static seed array plus small getter/
 * mutator functions, never a second competing mock-data architecture.
 *
 * There is no real Operator Listing model anywhere in this codebase or
 * (per the architecture audit) the backend — see
 * lib/vehicle-service-api.ts's header comment: "no KSRTC/operator-type
 * field exists anywhere in this schema". Listing *creation* (the full
 * category-specific forms with structured pricing) is explicitly out of
 * scope through this phase, so the only listings that can ever exist here
 * are the seeded demo rows below — editing/deleting them is real,
 * persisted interaction against that seed, not a second, fake layer on
 * top of it. Every row carries `source: "demo"` for exactly this reason:
 * once a real creation flow exists, operator-created rows would be
 * `source: "operator"` and the UI already knows to label them
 * differently (see components/operator/source-tag.tsx) — nothing about
 * this phase pretends a demo row is a real backend record.
 *
 * TODO(backend): once a real Operator Listing endpoint exists, replace
 * `getOperatorListings`/`updateListing`/`deleteListing` with real
 * `apiFetch` calls — every component reading from this module keeps
 * working unchanged.
 */

import { BUSINESS_TYPE_OPTIONS, BusinessType, OperatorFormalVerificationLevel, getOperatorOnboarding } from "./operator-onboarding";
import { getInboxRequest, submitInboxRequest } from "./demo-inbox";

// ---------------------------------------------------------------------
// Category-specific details — Phase 4 (Add Listing).
//
// The base OperatorListing fields below (name/location/availability/
// imageUrl) already cover everything the list/table/dashboard views need
// to DISPLAY a listing, regardless of category — see ListingsList and
// RecentListings, neither of which needed to change for this phase.
// `details` holds the rest of what the category-specific creation forms
// collect, read only by the forms themselves and the detail view.
// ---------------------------------------------------------------------

export interface VehicleListingDetails {
  vehicleType: string;
  registrationNumber: string;
  seatingCapacity: number;
  description: string;
  ac: boolean;
  facilities: string[];
  luggageCapacity: string;
  perDayPrice: number;
  perKmPrice?: number;
  driverAllowance?: number;
  additionalCharges?: string;
}

export interface HotelListingDetails {
  description: string;
  hotelCategory: string;
  address: string;
  district: string;
  pinCode: string;
  roomTypes: string;
  numberOfRooms: number;
  maxOccupancyPerRoom: number;
  facilities: string[];
  checkInTime: string;
  checkOutTime: string;
  pricePerRoomPerNight: number;
  extraPersonCharge?: number;
  mealInclusion: string;
  additionalCharges?: string;
}

export type MealAvailability = "breakfast" | "lunch" | "dinner";
export type DietaryOptions = "veg" | "non_veg" | "both";

export interface RestaurantListingDetails {
  description: string;
  cuisineType: string;
  address: string;
  district: string;
  pinCode: string;
  seatingCapacity: number;
  facilities: string[];
  dietaryOptions: DietaryOptions;
  mealAvailability: MealAvailability[];
  pricePerPerson: number;
  mealPackagePricing?: string;
  additionalCharges?: string;
}

export type ListingDetails = VehicleListingDetails | HotelListingDetails | RestaurantListingDetails;

/** Matches the formal 4-state vocabulary this phase establishes —
 *  "approved" and "active" are explicitly the SAME state (the MVP brief
 *  writes it "Approved/Active"), so there is exactly one status value for
 *  it, not two words for the same thing. */
export type ListingStatus = "draft" | "pending_review" | "approved" | "rejected";

export const LISTING_STATUS_LABEL: Record<ListingStatus, string> = {
  draft: "Draft",
  pending_review: "Pending Review",
  approved: "Approved",
  rejected: "Rejected",
};

/** One shared badge-color map — every place a status badge is rendered
 *  (the dashboard's Recent Listings widget, the full My Listings page)
 *  imports this instead of keeping its own copy, so the same status can
 *  never end up two different colors in two places. */
export const LISTING_STATUS_BADGE_CLASS: Record<ListingStatus, string> = {
  draft: "bg-navy/10 text-navy",
  pending_review: "bg-orange/10 text-orange",
  approved: "bg-mint/40 text-navy",
  rejected: "bg-destructive-soft text-destructive",
};

export interface OperatorListing {
  id: string;
  name: string;
  category: BusinessType;
  status: ListingStatus;
  imageUrl?: string;
  location: string;
  /** Free-text, category-appropriate ("40 seats", "18 rooms", "Seats up
   *  to 80") rather than a single numeric field that would mean different
   *  things for a vehicle vs. a restaurant. */
  availability: string;
  /** Only ever set when status is "rejected". */
  rejectionReason?: string;
  /** "demo" = one of the Phase 3 seed rows below; "operator" = created
   *  through the real Add Listing forms (Phase 4). The Sample tag
   *  (components/operator/listing-badges.tsx) only renders for "demo". */
  source: "demo" | "operator";
  createdAt: string;
  updatedAt: string;
  /** Only present on "operator"-sourced listings — the Phase 3 seed rows
   *  predate the full creation forms and never had this. */
  details?: ListingDetails;
}

const SEED_LISTINGS: OperatorListing[] = [
  {
    id: "listing-1",
    name: "AC Sleeper Coach — 40 Seater",
    category: "vehicle_provider",
    status: "approved",
    imageUrl: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80",
    location: "Kochi, Kerala",
    availability: "40 seats",
    source: "demo",
    createdAt: "2026-09-12",
    updatedAt: "2026-09-12",
  },
  {
    id: "listing-2",
    name: "Lakeside Residency — Deluxe Rooms",
    category: "hotel",
    status: "approved",
    imageUrl: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80",
    location: "Munnar, Kerala",
    availability: "18 rooms",
    source: "demo",
    createdAt: "2026-09-20",
    updatedAt: "2026-09-20",
  },
  {
    id: "listing-3",
    name: "Non-AC Pushback Coach — 32 Seater",
    category: "vehicle_provider",
    status: "pending_review",
    imageUrl: "https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=600&q=80",
    location: "Kochi, Kerala",
    availability: "32 seats",
    source: "demo",
    createdAt: "2026-10-28",
    updatedAt: "2026-10-28",
  },
  {
    id: "listing-4",
    name: "Green Leaf Family Restaurant",
    category: "restaurant",
    status: "pending_review",
    imageUrl: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80",
    location: "Thrissur, Kerala",
    availability: "Seats up to 80",
    source: "demo",
    createdAt: "2026-11-02",
    updatedAt: "2026-11-02",
  },
  {
    id: "listing-5",
    name: "Mini Tempo Traveller — 12 Seater",
    category: "vehicle_provider",
    status: "draft",
    location: "Kochi, Kerala",
    availability: "12 seats",
    source: "demo",
    createdAt: "2026-11-05",
    updatedAt: "2026-11-05",
  },
  {
    id: "listing-6",
    name: "Budget Inn — Standard Rooms",
    category: "hotel",
    status: "rejected",
    imageUrl: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=600&q=80",
    location: "Kozhikode, Kerala",
    availability: "10 rooms",
    rejectionReason: "Photos did not clearly show room interiors. Please resubmit with updated images and confirm fire-safety certification.",
    source: "demo",
    createdAt: "2026-10-15",
    updatedAt: "2026-10-30",
  },
  {
    id: "listing-7",
    name: "Spice Route Restaurant",
    category: "restaurant",
    status: "approved",
    imageUrl: "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=600&q=80",
    location: "Kochi, Kerala",
    availability: "Seats up to 60",
    source: "demo",
    createdAt: "2026-08-30",
    updatedAt: "2026-08-30",
  },
];

const LISTINGS_STORAGE_KEY = "tripconsole:operator-listings";

function readPersistedListings(): OperatorListing[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(LISTINGS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as OperatorListing[]) : null;
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writePersistedListings(listings: OperatorListing[]) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(LISTINGS_STORAGE_KEY, JSON.stringify(listings));
  } catch {
    // sessionStorage unavailable — edits just won't survive a reload;
    // in-memory state for this render still works.
  }
}

/** `demo=true` (the `?demo=1` flag, same convention as lib/user-trips.ts
 *  on the Organizer side) seeds the fixed rows above into this tab's
 *  session the first time it's set — from then on, the persisted
 *  (possibly edited/deleted) state is authoritative for this session
 *  regardless of whether the flag is still present, exactly like
 *  lib/demo-backend.ts's own seeded-then-persisted store. Without ever
 *  setting the flag, an operator genuinely has zero listings, since
 *  listing creation isn't built yet. */
export function getOperatorListings(demo: boolean): OperatorListing[] {
  const persisted = readPersistedListings();
  if (persisted) return applyAdminDecisions(persisted);
  if (!demo) return [];
  writePersistedListings(SEED_LISTINGS);
  return SEED_LISTINGS;
}

/** Patches one listing and bumps `updatedAt`. Editing an "approved"
 *  listing always forces it back to "pending_review" (see
 *  components/operator/listing-edit-dialog.tsx) — this function doesn't
 *  enforce that itself since the caller needs to *tell the operator*
 *  about it before the change happens, not have it happen silently. */
export function updateListing(id: string, patch: Partial<OperatorListing>): OperatorListing[] {
  const current = getOperatorListings(false);
  const next = current.map((l) => (l.id === id ? { ...l, ...patch, updatedAt: new Date().toISOString().slice(0, 10) } : l));
  writePersistedListings(next);
  const updated = next.find((l) => l.id === id);
  if (updated?.status === "pending_review") sendListingInboxRequest(updated);
  return next;
}

/** Creates a new Operator-submitted listing — the Phase 4 Add Listing
 *  forms' only write path. Always reads the CURRENT persisted array (the
 *  same one `updateListing`/`deleteListing` use) and prepends to it, so a
 *  new submission can never overwrite or reset the Phase 3 sample rows or
 *  anything the operator already created/edited this session.
 *
 * Per the verification model (see lib/operator-onboarding.ts and the
 * architecture audit's Admin section): there is no real Admin review
 * queue in this demo, so a new listing can never be anything other than
 * "pending_review" — there is no path here that sets "approved" directly,
 * by design, not by omission.
 */
export function createListing(input: {
  name: string;
  category: BusinessType;
  location: string;
  availability: string;
  imageUrl?: string;
  details: ListingDetails;
}): OperatorListing[] {
  const current = getOperatorListings(false);
  const now = new Date().toISOString().slice(0, 10);
  // Prefixed distinctly from the seed rows' "listing-N" ids (and from each
  // other via Date.now()+random) so a new submission can never collide
  // with an existing id, seeded or operator-created.
  const id = `op-listing-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const newListing: OperatorListing = {
    id,
    name: input.name,
    category: input.category,
    status: "pending_review",
    imageUrl: input.imageUrl,
    location: input.location,
    availability: input.availability,
    source: "operator",
    details: input.details,
    createdAt: now,
    updatedAt: now,
  };
  const next = [newListing, ...current];
  writePersistedListings(next);
  sendListingInboxRequest(newListing);
  return next;
}

/** Only ever called for a draft — see the confirmation gate in
 *  components/operator/listings-content.tsx. */
export function deleteListing(id: string): OperatorListing[] {
  const current = getOperatorListings(false);
  const next = current.filter((l) => l.id !== id);
  writePersistedListings(next);
  return next;
}

/** Always derived from the listings array itself — never a separately
 *  typed number that could drift out of sync with the actual rows. Both
 *  the Dashboard Overview and the My Listings page call this same
 *  function against the same `getOperatorListings` result, so their
 *  counts can never contradict each other. */
export function getListingCounts(listings: OperatorListing[]) {
  return {
    total: listings.length,
    draft: listings.filter((l) => l.status === "draft").length,
    pendingReview: listings.filter((l) => l.status === "pending_review").length,
    approved: listings.filter((l) => l.status === "approved").length,
    rejected: listings.filter((l) => l.status === "rejected").length,
  };
}

// ---------------------------------------------------------------------
// Listing visibility eligibility — Phase 8.
//
// Previously, "unverified operators' listings stay hidden from
// organizers" was true only as DESCRIPTIVE text (see
// components/operator/verification/verification-level-card.tsx and
// lib/operator-onboarding.ts#VERIFICATION_LEVEL_INFO) — nothing actually
// computed it, because this app has no public listing search/discovery
// surface for organizers to browse operator listings through (confirmed
// in the Phase 7 report and the original architecture audit). Phase 8
// makes the RULE real without inventing that missing discovery system:
// `getListingVisibilityEligibility` is the one, centralized place the
// rule is ever evaluated. Nothing elsewhere re-implements this check —
// components call this function (or `isListingEligibleForVisibility`)
// and render its result, they never compare `listing.status` and
// `formalLevel` themselves. When a real public listing query/endpoint
// exists, that's the one other place this same function's logic would be
// reused (server-side), not a second copy of the rule.
//
// This never mutates a listing's `status` and never auto-approves
// anything — eligibility is purely DERIVED, computed fresh from the
// current listing status + the operator's current formal verification
// level every time it's asked for, exactly like getListingCounts above.
// ---------------------------------------------------------------------

export type ListingVisibilityEligibility =
  | "eligible"
  | "hidden_operator_unverified"
  | "hidden_pending_review"
  | "hidden_rejected"
  | "hidden_draft";

export const LISTING_VISIBILITY_LABEL: Record<ListingVisibilityEligibility, string> = {
  eligible: "Eligible for visibility",
  hidden_operator_unverified: "Hidden — Operator verification required",
  hidden_pending_review: "Hidden — Listing approval pending",
  hidden_rejected: "Hidden — Listing rejected",
  hidden_draft: "Hidden — Listing is a draft",
};

export const LISTING_VISIBILITY_BADGE_CLASS: Record<ListingVisibilityEligibility, string> = {
  eligible: "bg-mint/40 text-navy",
  hidden_operator_unverified: "bg-navy/10 text-navy/60",
  hidden_pending_review: "bg-orange/10 text-orange",
  hidden_rejected: "bg-destructive-soft text-destructive",
  hidden_draft: "bg-navy/10 text-navy/60",
};

/** Listing-status reasons are checked first and win regardless of
 *  verification level (a Trusted operator's Pending Review listing is
 *  still hidden) — only once a listing is itself "approved" does the
 *  operator's formal verification level get consulted at all. */
export function getListingVisibilityEligibility(
  listing: Pick<OperatorListing, "status">,
  formalLevel: OperatorFormalVerificationLevel
): ListingVisibilityEligibility {
  if (listing.status === "draft") return "hidden_draft";
  if (listing.status === "pending_review") return "hidden_pending_review";
  if (listing.status === "rejected") return "hidden_rejected";
  // listing.status === "approved" from here.
  if (formalLevel === "unverified") return "hidden_operator_unverified";
  return "eligible"; // "verified" or "trusted"
}

export function isListingEligibleForVisibility(
  listing: Pick<OperatorListing, "status">,
  formalLevel: OperatorFormalVerificationLevel
): boolean {
  return getListingVisibilityEligibility(listing, formalLevel) === "eligible";
}

function formatInr(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

/** The one headline price to show for a listing — whichever field this
 *  category's `details` actually has, read loosely rather than with a
 *  per-category renderer. Shared by the detail dialog and the Phase 2
 *  listing card so the same listing never shows two different prices in
 *  two places. Returns null when the listing has no `details` (every
 *  Phase 3 seed row) or the category-appropriate price field is absent. */
export function getListingPrimaryPrice(listing: Pick<OperatorListing, "category" | "details">): string | null {
  const details = listing.details as Record<string, unknown> | undefined;
  if (!details) return null;
  if (listing.category === "vehicle_provider" && typeof details.perDayPrice === "number") {
    return `${formatInr(details.perDayPrice)} / day`;
  }
  if (listing.category === "hotel" && typeof details.pricePerRoomPerNight === "number") {
    return `${formatInr(details.pricePerRoomPerNight)} / room / night`;
  }
  if (listing.category === "restaurant" && typeof details.pricePerPerson === "number") {
    return `${formatInr(details.pricePerPerson)} / person`;
  }
  return null;
}

// ─── Demo inbox (lib/demo-inbox.ts) ─────────────────────────────────────
// A listing submitted for review goes to the Admin Panel's Services page;
// the admin's approval or rejection comes back here.

function sendListingInboxRequest(listing: OperatorListing) {
  const operator = getOperatorOnboarding();
  const category = BUSINESS_TYPE_OPTIONS.find((o) => o.id === listing.category)?.label ?? listing.category;
  submitInboxRequest({
    id: `listing:${listing.id}`,
    kind: "listing",
    title: listing.name,
    subtitle: `${category} · ${listing.location}`,
    details: [
      ["Operator", operator?.business.businessName || "—"],
      ["Category", category],
      ["Location", listing.location],
      ["Availability", listing.availability],
    ],
    documents: [],
  });
}

/** Applies admin decisions to listings still waiting for review. */
function applyAdminDecisions(listings: OperatorListing[]): OperatorListing[] {
  let changed = false;
  const next = listings.map((l) => {
    if (l.status !== "pending_review") return l;
    const request = getInboxRequest(`listing:${l.id}`);
    if (!request || request.status === "pending") return l;
    const decision = request.history[request.history.length - 1];
    changed = true;
    return request.status === "approved"
      ? { ...l, status: "approved" as const, rejectionReason: undefined }
      : { ...l, status: "rejected" as const, rejectionReason: decision?.reason };
  });
  if (changed) writePersistedListings(next);
  return next;
}
