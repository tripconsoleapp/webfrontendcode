/**
 * Data model for the /plan trip-creation module (Phase 1).
 * Self-contained — does not reuse or alter the legacy /trips/create
 * types in lib/listing-draft.ts.
 */

export type Region = "north" | "central" | "south";

export type TripType = "school" | "college" | "corporate" | "pilgrimage" | "family";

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
  verified: boolean;
  fieldNote: string;
}

export const ROUGH_DAYS_CHIPS: { label: string; value: number | null }[] = [
  { label: "1 day", value: 1 },
  { label: "2 to 3", value: 3 },
  { label: "4 to 5", value: 5 },
  { label: "6 or more", value: 7 },
  { label: "Not sure", value: null },
];
