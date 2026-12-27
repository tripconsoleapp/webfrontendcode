/**
 * Data model for the /plan trip-creation module (Phase 1).
 * Self-contained — does not reuse or alter the legacy /trips/create
 * types in lib/listing-draft.ts.
 */

export type Region = "north" | "central" | "south";

export type TripType = "school" | "college" | "corporate" | "pilgrimage" | "family";

export const ALL_TRIP_TYPES: TripType[] = ["school", "college", "corporate", "pilgrimage", "family"];

export type EntryMode = "theme" | "destination" | "chat";

export type Theme =
  | "cultural"
  | "beach"
  | "hill"
  | "pilgrimage"
  | "heritage"
  | "nature"
  | "adventure"
  | "educational";

export const ALL_THEMES: Theme[] = [
  "cultural",
  "beach",
  "hill",
  "pilgrimage",
  "heritage",
  "nature",
  "adventure",
  "educational",
];

/** A recurring (year-agnostic) crowded period — school holidays, a
 *  festival, etc. Matched against a trip's dates by month/day only, so it
 *  applies every year until replaced with a verified, dated source.
 *  Richer than Destination.rushMonths (which only ever drove a one-line
 *  note on /plan/explore) — this is what /plan/details' date-overlap
 *  advisory checks against. All seed values are placeholders. */
export interface RushPeriod {
  label: string;
  startMonth: number;
  startDay: number;
  endMonth: number;
  endDay: number;
  /** Always false for this seed set — not yet checked against KTDC/school calendars. */
  verified: boolean;
}

export interface Destination {
  id: string;
  name: string;
  nameMl: string;
  region: Region;
  /** Typical number of days a visitor spends in this destination alone. */
  typicalDays: number;
  /** Months (1-12) generally considered good to visit. */
  bestMonths: number[];
  /** Months (1-12) that tend to be crowded — shown as a rush-season note. */
  rushMonths: number[];
  /** Named, dated crowded periods — see RushPeriod. */
  rushPeriods: RushPeriod[];
}

export interface Place {
  id: string;
  name: string;
  nameMl: string;
  destinationId: string;
  themes: Theme[];
  lat: number;
  lng: number;
  /** Typical time spent on site, in hours. */
  visitHours: number;
  bestMonths: number[];
  /** Weekday names the place is closed, e.g. "monday". Empty when unknown/unverified. */
  closedDays: string[];
  timings: string | null;
  entryFee: number | null;
  studentFriendly: boolean;
  notes: string;
  /** Always false for this seed set — not yet checked against KTDC. */
  verified: boolean;
}

export interface GroupComposition {
  total: number;
  boys: number;
  girls: number;
  staff: number;
}

export type PlanStatus = "draft";

/** Room sharing size — how many travellers share one room. Staff rooms are
 *  always "double" regardless of this value (see lib/plan/services.ts). */
export type SharingSize = "double" | "triple" | "quad";

export type MealTier = "budget" | "standard";

export type BudgetBasis = "perRoomNight" | "perHeadNight";

/**
 * A night's room choice. Deliberately does NOT store room counts
 * (boysRooms/girlsRooms/staffRooms) — those are always derived live from
 * the trip's current group composition via computeRoomCounts() in
 * lib/plan/services.ts. Storing counts here would let them go stale the
 * moment the group size changes after a stay has already been picked.
 */
export interface RoomPlan {
  sharing: SharingSize;
  /** Total extra beds added across all rooms this night (not tracked
   *  per-individual-room — see lib/plan/services.ts's doc comment on why). */
  extraBeds: number;
}

/** Room counts derived live from a GroupComposition + SharingSize — see
 *  computeRoomCounts() in lib/plan/services.ts. */
export interface RoomCounts {
  boysRooms: number;
  girlsRooms: number;
  /** Always costed at "double" rate — see lib/plan/services.ts. */
  staffRooms: number;
}

export interface StayNightPlan {
  nightIndex: number;
  stayId: string | null;
  roomPlan: RoomPlan | null;
  earlyArrival: boolean;
}

export interface VehicleSelection {
  vehicleId: string;
  count: number;
}

export interface DayMealPlan {
  dayIndex: number;
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
  tier: MealTier;
}

export interface ServicesDraft {
  stays: StayNightPlan[];
  vehicles: VehicleSelection[];
  meals: DayMealPlan[];
  /** Selected activity ids (lib/plan/data/activities.json). */
  activities: string[];
  /** "I will arrange extra seats myself" — lets Continue proceed even when
   *  selected vehicle seats fall short of the group total. */
  extraSeatsArranged: boolean;
}

export const EMPTY_SERVICES: ServicesDraft = {
  stays: [],
  vehicles: [],
  meals: [],
  activities: [],
  extraSeatsArranged: false,
};

/** Whether a night needs a hotel room ("stay"), is spent travelling through
 *  the night ("overnight" — adds a vehicle night-halt cost instead), or the
 *  group simply goes home ("home" — needs neither). Used by
 *  lib/plan/itinerary.ts (auto default) and the editable override below. */
export type NightType = "stay" | "overnight" | "home";

/** One day of the user-editable itinerary — just the place ids in the
 *  order the user put them. See lib/plan/itinerary.ts's reconciliation
 *  logic for how this is kept in sync with the cart and the chosen dates. */
export interface ManualItineraryDay {
  placeIds: string[];
}

/**
 * The persisted, user-editable itinerary (drag/drop day assignment + order,
 * "Unscheduled" overflow, and per-night type overrides). Null until the
 * itinerary page's first auto-seed or the first manual edit — see
 * lib/plan/itinerary.ts's reconcileManualItinerary()/getManualItinerary().
 */
export interface ManualItinerary {
  days: ManualItineraryDay[];
  /** Cart places not yet assigned to a day. */
  unscheduled: string[];
  /** Per-night override; index i = the night between day i and day i+1.
   *  null = no explicit choice yet, use the auto heuristic default. */
  nightTypeOverrides: (NightType | null)[];
}

export interface TripDraft {
  tripType: TripType | null;
  entryMode: EntryMode | null;
  /** Rough length of trip in days — set by a chip choice, a date range, or a cart-size suggestion. Null = not yet known. */
  roughDays: number | null;
  /** Place ids, in the order the user added them (not necessarily route order). */
  cart: string[];
  startDate: string | null;
  endDate: string | null;
  group: GroupComposition;
  /** Free-text start location — no geocoding in Phase 1, see lib/plan/route.ts. */
  startLocation: string;
  returnToStart: boolean;
  services: ServicesDraft;
  budgetPerHead: number | null;
  budgetBasis: BudgetBasis;
  /** Set once, the first time /plan/estimate computes a figure — the
   *  estimate's stated 7-day validity window is measured from this. */
  estimateGeneratedAt: string | null;
  status: PlanStatus;
  /** User-editable itinerary (day assignment/order + night-type overrides).
   *  Null until first touched — see lib/plan/itinerary.ts. */
  manualItinerary: ManualItinerary | null;
}

export const EMPTY_GROUP: GroupComposition = { total: 0, boys: 0, girls: 0, staff: 0 };

export const EMPTY_DRAFT: TripDraft = {
  tripType: null,
  entryMode: null,
  roughDays: null,
  cart: [],
  startDate: null,
  endDate: null,
  group: EMPTY_GROUP,
  startLocation: "",
  returnToStart: true,
  services: EMPTY_SERVICES,
  budgetPerHead: null,
  budgetBasis: "perRoomNight",
  estimateGeneratedAt: null,
  status: "draft",
  manualItinerary: null,
};

export const TRIP_TYPE_LABELS: Record<TripType, string> = {
  school: "School",
  college: "College",
  corporate: "Corporate",
  pilgrimage: "Pilgrimage",
  family: "Family",
};

export const THEME_LABELS: Record<Theme, string> = {
  cultural: "Cultural",
  beach: "Beach",
  hill: "Hill",
  pilgrimage: "Pilgrimage",
  heritage: "Heritage",
  nature: "Nature",
  adventure: "Adventure",
  educational: "Educational",
};

// ============================================================
// Services data (stays/vehicles/meals/activities) — all seed records are
// unverified placeholders, each carrying verified:false and a fieldNote
// saying so. See lib/plan/data/*.json.
// ============================================================

export type StayType = "budget" | "hotel" | "homestay" | "resort" | "kerala-tourism-style";

export interface RoomRates {
  double: number;
  triple: number;
  quad: number;
}

export interface Stay {
  id: string;
  name: string;
  destinationId: string;
  type: StayType;
  /** Null until a real partner is onboarded. */
  partnerId: string | null;
  /** Per room, per night. */
  roomRates: RoomRates;
  extraBedRate: number;
  maxExtraBedsPerRoom: number;
  checkInTime: string;
  checkOutTime: string;
  studentFriendly: boolean;
  verified: boolean;
  fieldNote: string;
}

export interface Vehicle {
  id: string;
  name: string;
  seats: number;
  ratePerKm: number;
  minKmPerDay: number;
  driverBattaPerDay: number;
  nightHaltCharge: number;
  tollPer100Km: number;
  /** Large buses are often restricted on narrow ghat/hill roads — default
   *  false until verified per destination/route. */
  largeBusRestricted: boolean;
  /** Null until a real partner is onboarded — see Stay.partnerId. */
  partnerId: string | null;
  verified: boolean;
  fieldNote: string;
}

export interface MealRateRange {
  min: number;
  max: number;
}

export interface MealRates {
  budget: MealRateRange;
  standard: MealRateRange;
}

export interface MealRateTable {
  breakfast: MealRates;
  lunch: MealRates;
  dinner: MealRates;
}

export interface Activity {
  id: string;
  name: string;
  destinationId: string;
  perHeadPrice: number;
  durationHours: number;
  /** Null until a real partner is onboarded — see Stay.partnerId. */
  partnerId: string | null;
  verified: boolean;
  fieldNote: string;
}

// ============================================================
// Ready routes — curated, pre-built itineraries an organizer can adopt in
// one click instead of assembling a trip place by place. See
// lib/plan/data/routes.json and the "Ready routes" tab on /plan/explore.
// ============================================================

export interface Route {
  id: string;
  title: string;
  titleMl: string;
  themes: Theme[];
  tripTypes: TripType[];
  days: number;
  /** Place ids, in visit order. */
  placeIds: string[];
  notes: string;
}

// ============================================================
// Revenue share model — internal only, never shown to the traveller. See
// lib/plan/data/partners.json and lib/plan/revenue.ts.
// ============================================================

export type PartnerType = "ktdc" | "private_stay" | "ksrtc" | "private_operator" | "restaurant";

export const PARTNER_TYPE_LABELS: Record<PartnerType, string> = {
  ktdc: "KTDC property",
  private_stay: "Private stay",
  ksrtc: "KSRTC",
  private_operator: "Private operator",
  restaurant: "Restaurant",
};

export interface Partner {
  id: string;
  name: string;
  type: PartnerType;
  /** Percent of the gross item amount Trip.Console keeps. Placeholder
   *  until real contracts are signed. Always 0 for type "ksrtc" — see
   *  profitShareRate instead. */
  commissionRate: number;
  /** Only meaningful for type "ksrtc": trips run under the KSRTC label
   *  share a slice of Trip.Console's own margin instead of KSRTC paying a
   *  commission. Percent, placeholder. Null for every other partner type. */
  profitShareRate: number | null;
  revenueShareNote: string;
  gstNote: string;
  /** Always false for this seed set — confirm with CA / real contracts. */
  verified: boolean;
}

export const ROUGH_DAYS_CHIPS: { label: string; value: number | null }[] = [
  { label: "1 day", value: 1 },
  { label: "2 to 3", value: 3 },
  { label: "4 to 5", value: 5 },
  { label: "6 or more", value: 7 },
  { label: "Not sure", value: null },
];
