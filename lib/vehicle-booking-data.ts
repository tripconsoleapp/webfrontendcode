/**
 * Standalone Vehicle Booking — MOCK catalog (frontend-only).
 *
 * Deliberately separate from lib/mock-vehicle-catalog.ts (Trip Builder's
 * transport flow) and from Trip Builder's KSRTC eligibility logic
 * (lib/transport-eligibility.ts, components/trips/transport/
 * ksrtc-eligibility-note.tsx) — neither is imported or referenced
 * anywhere in this standalone flow. The 5 vehicle-type categories below
 * intentionally mirror the names/shape already established in
 * lib/mock-vehicle-catalog.ts's VEHICLE_TYPES (not imported — this is a
 * fresh, independent copy) since that's the existing TripConsole
 * convention for these categories.
 *
 * Distances are computed from rough relative map positions rather than a
 * giant pairwise lookup table, so every pickup/drop combination produces
 * a plausible, deterministic distance for mock pricing. These are NOT
 * real road distances.
 */

export type VehicleCategoryId =
  | "ac-sleeper-bus"
  | "non-ac-sleeper-bus"
  | "mini-bus"
  | "tempo-traveller"
  | "car"
  | "bus"
  | "hatchback"
  | "sedan"
  | "suv"
  | "muv";
export type CancellationTerms = "free" | "non_refundable";

export interface VehicleLocation {
  id: string;
  name: string;
  region: string;
  x: number;
  y: number;
}

export interface VehicleCategory {
  id: VehicleCategoryId;
  name: string;
  capacityRange: string;
  idealFor: string;
  fromPrice: number;
  image: string;
}

export interface VehicleListing {
  id: string;
  categoryId: VehicleCategoryId;
  operatorName: string;
  name: string;
  image: string;
  seatingCapacity: number;
  luggageCapacity: string;
  ac: boolean;
  driverIncluded: boolean;
  baseFare: number;
  perKmRate: number;
  rating: number;
  reviewCount: number;
  amenities: string[];
  cancellation: CancellationTerms;
  freeCancellationHoursBeforePickup?: number;
  /** Id into VEHICLE_LOCATIONS. Optional — existing listings predate this field. */
  pickupLocationId?: string;
}

export const VEHICLE_LOCATIONS: VehicleLocation[] = [
  { id: "kochi", name: "Kochi", region: "Kerala", x: 2, y: 4 },
  { id: "munnar", name: "Munnar", region: "Kerala", x: 4, y: 4 },
  { id: "thekkady", name: "Thekkady", region: "Kerala", x: 4, y: 3 },
  { id: "alappuzha", name: "Alappuzha", region: "Kerala", x: 1, y: 3 },
  { id: "kovalam", name: "Kovalam", region: "Kerala", x: 2, y: 0 },
  { id: "wayanad", name: "Wayanad", region: "Kerala", x: 0, y: 9 },
  { id: "kozhikode", name: "Kozhikode", region: "Kerala", x: 0, y: 7 },
  { id: "trivandrum", name: "Trivandrum", region: "Kerala", x: 2, y: 0.5 },
  { id: "kollam", name: "Kollam", region: "Kerala", x: 1, y: 2 },
  { id: "kottayam", name: "Kottayam", region: "Kerala", x: 2, y: 2.5 },
  { id: "kannur", name: "Kannur", region: "Kerala", x: 0, y: 10.5 },
  { id: "thrissur", name: "Thrissur", region: "Kerala", x: 1.5, y: 5.5 },
  { id: "palakkad", name: "Palakkad", region: "Kerala", x: 3, y: 5.5 },
  { id: "kasaragod", name: "Kasaragod", region: "Kerala", x: -0.5, y: 12 },
];

const KM_PER_UNIT = 55;
const MIN_DISTANCE_KM = 25;

export function getLocationById(id: string): VehicleLocation | null {
  return VEHICLE_LOCATIONS.find((l) => l.id === id) ?? null;
}

export function computeDistanceKm(pickupId: string, dropId: string): number {
  if (pickupId === dropId) return MIN_DISTANCE_KM;
  const a = getLocationById(pickupId);
  const b = getLocationById(dropId);
  if (!a || !b) return MIN_DISTANCE_KM;
  const raw = Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2) * KM_PER_UNIT;
  return Math.max(MIN_DISTANCE_KM, Math.round(raw));
}

const IMG = {
  acSleeper: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1000&q=80",
  nonAcSleeper: "https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=1000&q=80",
  miniBus: "https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=1000&q=80",
  tempo: "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?auto=format&fit=crop&w=1000&q=80",
  sedan: "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1000&q=80",
  suv: "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1000&q=80",
  luxurySedan: "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1000&q=80",
};

export const VEHICLE_CATEGORIES: VehicleCategory[] = [
  { id: "ac-sleeper-bus", name: "AC Sleeper Bus", capacityRange: "40–52 seats", idealFor: "Best for long-distance, large groups", fromPrice: 25000, image: IMG.acSleeper },
  { id: "non-ac-sleeper-bus", name: "Non-AC Sleeper Bus", capacityRange: "40–50 seats", idealFor: "Budget-friendly for large groups", fromPrice: 18000, image: IMG.nonAcSleeper },
  { id: "mini-bus", name: "Mini Bus", capacityRange: "20–35 seats", idealFor: "Ideal for medium-sized groups", fromPrice: 15000, image: IMG.miniBus },
  { id: "tempo-traveller", name: "Tempo Traveller", capacityRange: "12–17 seats", idealFor: "Ideal for small to mid-size groups", fromPrice: 8500, image: IMG.tempo },
  { id: "car", name: "Car", capacityRange: "4–7 seats", idealFor: "Best for individuals or small families", fromPrice: 2800, image: IMG.sedan },
  { id: "bus", name: "Bus", capacityRange: "30–45 seats", idealFor: "Day-use seater bus for large groups", fromPrice: 16500, image: IMG.nonAcSleeper },
  { id: "hatchback", name: "Hatchback", capacityRange: "4–5 seats", idealFor: "Most economical option for solo or duo travellers", fromPrice: 2200, image: IMG.sedan },
  { id: "sedan", name: "Sedan", capacityRange: "4–5 seats", idealFor: "Comfortable option for small families or business travel", fromPrice: 3200, image: IMG.sedan },
  { id: "suv", name: "SUV", capacityRange: "6–7 seats", idealFor: "Ideal for families with extra luggage", fromPrice: 4200, image: IMG.suv },
  { id: "muv", name: "MUV", capacityRange: "7–9 seats", idealFor: "Largest private option for bigger families or small groups", fromPrice: 5200, image: IMG.tempo },
];

export function getCategoryById(id: string): VehicleCategory | null {
  return VEHICLE_CATEGORIES.find((c) => c.id === id) ?? null;
}

function v(input: Omit<VehicleListing, "luggageCapacity" | "driverIncluded"> & Partial<Pick<VehicleListing, "luggageCapacity" | "driverIncluded">>): VehicleListing {
  return { luggageCapacity: "Roof carrier", driverIncluded: true, ...input };
}

export const MOCK_VEHICLES: VehicleListing[] = [
  // ---------------- AC Sleeper Bus ----------------
  v({
    id: "kt-ac-sleeper-52",
    categoryId: "ac-sleeper-bus",
    operatorName: "Kerala Travels Pvt Ltd",
    name: "Volvo Multi-Axle AC Sleeper (52 Seater)",
    image: IMG.acSleeper,
    seatingCapacity: 52,
    ac: true,
    baseFare: 20000,
    perKmRate: 50,
    rating: 4.8,
    reviewCount: 127,
    amenities: ["AC", "Reclining Seats", "Charging Point", "Blanket"],
    cancellation: "free",
    freeCancellationHoursBeforePickup: 24,
  }),
  v({
    id: "ev-ac-sleeper-45",
    categoryId: "ac-sleeper-bus",
    operatorName: "Everest Travel Solutions",
    name: "AC Sleeper Coach (45 Seater)",
    image: IMG.acSleeper,
    seatingCapacity: 45,
    ac: true,
    baseFare: 17000,
    perKmRate: 46,
    rating: 4.4,
    reviewCount: 64,
    amenities: ["AC", "Reclining Seats", "Charging Point"],
    cancellation: "non_refundable",
  }),
  // ---------------- Non-AC Sleeper Bus ----------------
  v({
    id: "gm-nonac-sleeper-50",
    categoryId: "non-ac-sleeper-bus",
    operatorName: "Green Meadows Transport",
    name: "Non-AC Sleeper Coach (50 Seater)",
    image: IMG.nonAcSleeper,
    seatingCapacity: 50,
    ac: false,
    baseFare: 12000,
    perKmRate: 33,
    rating: 4.1,
    reviewCount: 38,
    amenities: ["Reclining Seats", "Music System"],
    cancellation: "non_refundable",
  }),
  // ---------------- Mini Bus ----------------
  v({
    id: "mini-bus-32",
    categoryId: "mini-bus",
    operatorName: "South Coast Taxis",
    name: "Mini Bus (32 Seater)",
    image: IMG.miniBus,
    seatingCapacity: 32,
    ac: true,
    baseFare: 4200,
    perKmRate: 40,
    rating: 4.3,
    reviewCount: 71,
    amenities: ["AC", "Music System"],
    cancellation: "non_refundable",
  }),
  v({
    id: "mini-bus-25",
    categoryId: "mini-bus",
    operatorName: "South Coast Taxis",
    name: "Mini Bus (25 Seater)",
    image: IMG.miniBus,
    seatingCapacity: 25,
    ac: true,
    baseFare: 3500,
    perKmRate: 35,
    rating: 4.2,
    reviewCount: 61,
    amenities: ["AC", "Music System"],
    cancellation: "non_refundable",
  }),
  // ---------------- Tempo Traveller ----------------
  v({
    id: "tempo-17-seater",
    categoryId: "tempo-traveller",
    operatorName: "Group Travel Kerala",
    name: "Tempo Traveller (17 Seater)",
    image: IMG.tempo,
    seatingCapacity: 17,
    ac: true,
    baseFare: 2000,
    perKmRate: 28,
    rating: 4.3,
    reviewCount: 98,
    amenities: ["AC", "Pushback Seats"],
    cancellation: "non_refundable",
  }),
  v({
    id: "tempo-12-seater",
    categoryId: "tempo-traveller",
    operatorName: "Group Travel Kerala",
    name: "Tempo Traveller (12 Seater)",
    image: IMG.tempo,
    seatingCapacity: 12,
    ac: true,
    baseFare: 1500,
    perKmRate: 24,
    rating: 4.5,
    reviewCount: 143,
    amenities: ["AC", "Music System", "Pushback Seats"],
    cancellation: "non_refundable",
  }),
  // ---------------- Car ----------------
  v({
    id: "swift-dzire-ac",
    categoryId: "car",
    operatorName: "Kerala Drive Rentals",
    name: "Swift Dzire (or equivalent)",
    image: IMG.sedan,
    seatingCapacity: 4,
    luggageCapacity: "2 medium bags",
    ac: true,
    baseFare: 500,
    perKmRate: 14,
    rating: 4.6,
    reviewCount: 312,
    amenities: ["AC", "Music System", "Charging Point"],
    cancellation: "free",
    freeCancellationHoursBeforePickup: 6,
  }),
  v({
    id: "ertiga-ac",
    categoryId: "car",
    operatorName: "Western Ghats Travels",
    name: "Maruti Ertiga (or equivalent)",
    image: IMG.suv,
    seatingCapacity: 6,
    luggageCapacity: "3 large bags",
    ac: true,
    baseFare: 800,
    perKmRate: 18,
    rating: 4.7,
    reviewCount: 256,
    amenities: ["AC", "Music System", "Charging Point", "Extra Legroom"],
    cancellation: "free",
    freeCancellationHoursBeforePickup: 6,
  }),
  v({
    id: "innova-crysta",
    categoryId: "car",
    operatorName: "Kerala Drive Rentals",
    name: "Toyota Innova Crysta",
    image: IMG.suv,
    seatingCapacity: 7,
    luggageCapacity: "4 large bags",
    ac: true,
    baseFare: 950,
    perKmRate: 19,
    rating: 4.8,
    reviewCount: 401,
    amenities: ["AC", "Music System", "Charging Point", "Extra Legroom"],
    cancellation: "free",
    freeCancellationHoursBeforePickup: 12,
  }),
  v({
    id: "camry-luxury",
    categoryId: "car",
    operatorName: "Prestige Chauffeurs",
    name: "Toyota Camry (Luxury)",
    image: IMG.luxurySedan,
    seatingCapacity: 4,
    luggageCapacity: "2 large bags",
    ac: true,
    baseFare: 1200,
    perKmRate: 22,
    rating: 4.9,
    reviewCount: 74,
    amenities: ["AC", "Leather Seats", "Music System", "Charging Point", "Bottled Water"],
    cancellation: "free",
    freeCancellationHoursBeforePickup: 24,
  }),
  // ---------------- Car (expansion) ----------------
  v({ id: "car-exp-01", categoryId: "car", operatorName: "South Coast Taxis", name: "Hyundai Xcent (or equivalent)", image: IMG.sedan, seatingCapacity: 4, luggageCapacity: "2 medium bags", ac: true, baseFare: 550, perKmRate: 15, rating: 4.3, reviewCount: 120, amenities: ["AC", "Music System"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "trivandrum" }),
  v({ id: "car-exp-02", categoryId: "car", operatorName: "Group Travel Kerala", name: "Honda Amaze (or equivalent)", image: IMG.sedan, seatingCapacity: 4, ac: true, baseFare: 600, perKmRate: 16, rating: 4.4, reviewCount: 140, amenities: ["AC", "Charging Point"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "kozhikode" }),
  v({ id: "car-exp-03", categoryId: "car", operatorName: "Malabar Motors", name: "Maruti Dzire (or equivalent)", image: IMG.sedan, seatingCapacity: 4, ac: true, baseFare: 520, perKmRate: 14, rating: 4.2, reviewCount: 95, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "kollam" }),
  v({ id: "car-exp-04", categoryId: "car", operatorName: "Spice Coast Travels", name: "Toyota Etios (or equivalent)", image: IMG.sedan, seatingCapacity: 4, ac: true, baseFare: 650, perKmRate: 17, rating: 4.5, reviewCount: 160, amenities: ["AC", "Music System", "Charging Point"], cancellation: "free", freeCancellationHoursBeforePickup: 12, pickupLocationId: "kottayam" }),
  v({ id: "car-exp-05", categoryId: "car", operatorName: "Backwater Cabs", name: "Maruti Ciaz (or equivalent)", image: IMG.sedan, seatingCapacity: 5, ac: true, baseFare: 700, perKmRate: 17, rating: 4.4, reviewCount: 88, amenities: ["AC", "Extra Legroom"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "thrissur" }),
  v({ id: "car-exp-06", categoryId: "car", operatorName: "Hilltop Cab Co.", name: "Honda City (or equivalent)", image: IMG.sedan, seatingCapacity: 4, ac: true, baseFare: 720, perKmRate: 18, rating: 4.6, reviewCount: 210, amenities: ["AC", "Music System"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "palakkad" }),
  v({ id: "car-exp-07", categoryId: "car", operatorName: "North Malabar Tourist Cars", name: "Maruti Dzire (or equivalent)", image: IMG.sedan, seatingCapacity: 4, ac: true, baseFare: 580, perKmRate: 15, rating: 4.1, reviewCount: 70, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "kannur" }),
  v({ id: "car-exp-08", categoryId: "car", operatorName: "Sunrise Group Travels", name: "Volkswagen Vento (or equivalent)", image: IMG.sedan, seatingCapacity: 4, ac: true, baseFare: 780, perKmRate: 19, rating: 4.5, reviewCount: 65, amenities: ["AC", "Leather Seats", "Music System"], cancellation: "free", freeCancellationHoursBeforePickup: 12, pickupLocationId: "kasaragod" }),
  v({ id: "car-exp-09", categoryId: "car", operatorName: "Kerala Pilgrim Cabs", name: "Maruti Dzire (or equivalent)", image: IMG.sedan, seatingCapacity: 4, ac: true, baseFare: 550, perKmRate: 14, rating: 4.3, reviewCount: 150, amenities: ["AC"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "munnar" }),
  // ---------------- AC Sleeper Bus (expansion) ----------------
  v({ id: "ac-sleeper-exp-01", categoryId: "ac-sleeper-bus", operatorName: "South Coast Taxis", name: "AC Sleeper Coach (48 Seater)", image: IMG.acSleeper, seatingCapacity: 48, ac: true, baseFare: 19000, perKmRate: 48, rating: 4.4, reviewCount: 70, amenities: ["AC", "Reclining Seats", "Charging Point"], cancellation: "non_refundable", pickupLocationId: "kochi" }),
  v({ id: "ac-sleeper-exp-02", categoryId: "ac-sleeper-bus", operatorName: "Group Travel Kerala", name: "Volvo AC Sleeper (40 Seater)", image: IMG.acSleeper, seatingCapacity: 40, ac: true, baseFare: 16500, perKmRate: 44, rating: 4.3, reviewCount: 55, amenities: ["AC", "Blanket", "Charging Point"], cancellation: "free", freeCancellationHoursBeforePickup: 24, pickupLocationId: "munnar" }),
  v({ id: "ac-sleeper-exp-03", categoryId: "ac-sleeper-bus", operatorName: "KSRTC", name: "Garuda AC Sleeper (50 Seater)", image: IMG.acSleeper, seatingCapacity: 50, ac: true, baseFare: 15000, perKmRate: 40, rating: 4.1, reviewCount: 300, amenities: ["AC", "Reclining Seats"], cancellation: "non_refundable", pickupLocationId: "alappuzha" }),
  v({ id: "ac-sleeper-exp-04", categoryId: "ac-sleeper-bus", operatorName: "Coastal Express Travels", name: "AC Sleeper Coach (45 Seater)", image: IMG.acSleeper, seatingCapacity: 45, ac: true, baseFare: 17000, perKmRate: 45, rating: 4.5, reviewCount: 80, amenities: ["AC", "Reclining Seats", "Blanket"], cancellation: "free", freeCancellationHoursBeforePickup: 24, pickupLocationId: "wayanad" }),
  v({ id: "ac-sleeper-exp-05", categoryId: "ac-sleeper-bus", operatorName: "Sunrise Group Travels", name: "AC Sleeper Coach (52 Seater)", image: IMG.acSleeper, seatingCapacity: 52, ac: true, baseFare: 19500, perKmRate: 50, rating: 4.2, reviewCount: 45, amenities: ["AC", "Charging Point"], cancellation: "non_refundable", pickupLocationId: "trivandrum" }),
  v({ id: "ac-sleeper-exp-06", categoryId: "ac-sleeper-bus", operatorName: "KSRTC", name: "Garuda Maharaja AC Sleeper (48 Seater)", image: IMG.acSleeper, seatingCapacity: 48, ac: true, baseFare: 14500, perKmRate: 38, rating: 4.0, reviewCount: 280, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "kozhikode" }),
  v({ id: "ac-sleeper-exp-07", categoryId: "ac-sleeper-bus", operatorName: "Blue Nilgiri Travels", name: "AC Sleeper Coach (44 Seater)", image: IMG.acSleeper, seatingCapacity: 44, ac: true, baseFare: 16800, perKmRate: 43, rating: 4.6, reviewCount: 95, amenities: ["AC", "Reclining Seats", "Charging Point", "Blanket"], cancellation: "free", freeCancellationHoursBeforePickup: 24, pickupLocationId: "kollam" }),
  v({ id: "ac-sleeper-exp-08", categoryId: "ac-sleeper-bus", operatorName: "Hilltop Cab Co.", name: "AC Sleeper Coach (40 Seater)", image: IMG.acSleeper, seatingCapacity: 40, ac: true, baseFare: 15500, perKmRate: 41, rating: 4.3, reviewCount: 50, amenities: ["AC", "Reclining Seats"], cancellation: "non_refundable", pickupLocationId: "thekkady" }),
  v({ id: "ac-sleeper-exp-09", categoryId: "ac-sleeper-bus", operatorName: "Sabarimala Yatra Travels", name: "AC Sleeper Coach (46 Seater)", image: IMG.acSleeper, seatingCapacity: 46, ac: true, baseFare: 16200, perKmRate: 42, rating: 4.4, reviewCount: 160, amenities: ["AC", "Charging Point"], cancellation: "free", freeCancellationHoursBeforePickup: 12, pickupLocationId: "kottayam" }),
  // ---------------- Non-AC Sleeper Bus (expansion) ----------------
  v({ id: "nonac-sleeper-exp-01", categoryId: "non-ac-sleeper-bus", operatorName: "Green Meadows Transport", name: "Non-AC Sleeper Coach (44 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 44, ac: false, baseFare: 10500, perKmRate: 30, rating: 4.0, reviewCount: 40, amenities: ["Reclining Seats"], cancellation: "non_refundable", pickupLocationId: "thrissur" }),
  v({ id: "nonac-sleeper-exp-02", categoryId: "non-ac-sleeper-bus", operatorName: "KSRTC", name: "Super Fast Non-AC Sleeper (50 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 50, ac: false, baseFare: 11500, perKmRate: 32, rating: 4.1, reviewCount: 350, amenities: ["Reclining Seats", "Music System"], cancellation: "non_refundable", pickupLocationId: "palakkad" }),
  v({ id: "nonac-sleeper-exp-03", categoryId: "non-ac-sleeper-bus", operatorName: "Periyar Valley Travels", name: "Non-AC Sleeper Coach (42 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 42, ac: false, baseFare: 9800, perKmRate: 28, rating: 3.9, reviewCount: 25, amenities: ["Reclining Seats"], cancellation: "non_refundable", pickupLocationId: "kannur" }),
  v({ id: "nonac-sleeper-exp-04", categoryId: "non-ac-sleeper-bus", operatorName: "Southern Cross Coaches", name: "Non-AC Sleeper Coach (48 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 48, ac: false, baseFare: 12200, perKmRate: 34, rating: 4.2, reviewCount: 60, amenities: ["Reclining Seats", "Music System"], cancellation: "non_refundable", pickupLocationId: "kasaragod" }),
  v({ id: "nonac-sleeper-exp-05", categoryId: "non-ac-sleeper-bus", operatorName: "KSRTC", name: "Ordinary Non-AC Sleeper (50 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 50, ac: false, baseFare: 11000, perKmRate: 31, rating: 4.0, reviewCount: 400, amenities: ["Reclining Seats"], cancellation: "non_refundable", pickupLocationId: "kochi" }),
  v({ id: "nonac-sleeper-exp-06", categoryId: "non-ac-sleeper-bus", operatorName: "North Malabar Tourist Cars", name: "Non-AC Sleeper Coach (40 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 40, ac: false, baseFare: 9500, perKmRate: 27, rating: 4.3, reviewCount: 45, amenities: ["Reclining Seats", "Music System"], cancellation: "non_refundable", pickupLocationId: "munnar" }),
  v({ id: "nonac-sleeper-exp-07", categoryId: "non-ac-sleeper-bus", operatorName: "Vembanad Transports", name: "Non-AC Sleeper Coach (46 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 46, ac: false, baseFare: 10200, perKmRate: 29, rating: 4.1, reviewCount: 38, amenities: ["Reclining Seats"], cancellation: "non_refundable", pickupLocationId: "alappuzha" }),
  v({ id: "nonac-sleeper-exp-08", categoryId: "non-ac-sleeper-bus", operatorName: "Silver Line Tempo Services", name: "Non-AC Sleeper Coach (44 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 44, ac: false, baseFare: 9700, perKmRate: 28, rating: 3.8, reviewCount: 20, amenities: ["Reclining Seats"], cancellation: "non_refundable", pickupLocationId: "wayanad" }),
  v({ id: "nonac-sleeper-exp-09", categoryId: "non-ac-sleeper-bus", operatorName: "Kerala Pilgrim Cabs", name: "Non-AC Sleeper Coach (50 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 50, ac: false, baseFare: 12500, perKmRate: 35, rating: 4.4, reviewCount: 80, amenities: ["Reclining Seats", "Music System"], cancellation: "non_refundable", pickupLocationId: "trivandrum" }),
  // ---------------- Mini Bus (expansion) ----------------
  v({ id: "mini-bus-exp-01", categoryId: "mini-bus", operatorName: "Highway Kings Travels", name: "Mini Bus (30 Seater)", image: IMG.miniBus, seatingCapacity: 30, ac: true, baseFare: 4500, perKmRate: 38, rating: 4.5, reviewCount: 80, amenities: ["AC", "Music System"], cancellation: "non_refundable", pickupLocationId: "kozhikode" }),
  v({ id: "mini-bus-exp-02", categoryId: "mini-bus", operatorName: "Malabar Motors", name: "Mini Bus (22 Seater)", image: IMG.miniBus, seatingCapacity: 22, ac: false, baseFare: 3300, perKmRate: 32, rating: 4.0, reviewCount: 35, amenities: ["Music System"], cancellation: "non_refundable", pickupLocationId: "kollam" }),
  v({ id: "mini-bus-exp-03", categoryId: "mini-bus", operatorName: "Spice Coast Travels", name: "Mini Bus (28 Seater)", image: IMG.miniBus, seatingCapacity: 28, ac: true, baseFare: 4000, perKmRate: 36, rating: 4.3, reviewCount: 55, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "kottayam" }),
  v({ id: "mini-bus-exp-04", categoryId: "mini-bus", operatorName: "Coastal Express Travels", name: "Mini Bus (32 Seater)", image: IMG.miniBus, seatingCapacity: 32, ac: true, baseFare: 4700, perKmRate: 40, rating: 4.4, reviewCount: 90, amenities: ["AC", "Music System"], cancellation: "non_refundable", pickupLocationId: "thrissur" }),
  v({ id: "mini-bus-exp-05", categoryId: "mini-bus", operatorName: "KSRTC", name: "Mini Bus (35 Seater)", image: IMG.miniBus, seatingCapacity: 35, ac: false, baseFare: 4800, perKmRate: 41, rating: 4.0, reviewCount: 220, amenities: ["Music System"], cancellation: "non_refundable", pickupLocationId: "palakkad" }),
  v({ id: "mini-bus-exp-06", categoryId: "mini-bus", operatorName: "Blue Nilgiri Travels", name: "Mini Bus (24 Seater)", image: IMG.miniBus, seatingCapacity: 24, ac: true, baseFare: 3600, perKmRate: 34, rating: 4.4, reviewCount: 48, amenities: ["AC", "Music System"], cancellation: "non_refundable", pickupLocationId: "kannur" }),
  v({ id: "mini-bus-exp-07", categoryId: "mini-bus", operatorName: "North Malabar Tourist Cars", name: "Mini Bus (20 Seater)", image: IMG.miniBus, seatingCapacity: 20, ac: false, baseFare: 3000, perKmRate: 30, rating: 4.1, reviewCount: 30, amenities: ["Music System"], cancellation: "non_refundable", pickupLocationId: "kasaragod" }),
  v({ id: "mini-bus-exp-08", categoryId: "mini-bus", operatorName: "Sunrise Group Travels", name: "Mini Bus (26 Seater)", image: IMG.miniBus, seatingCapacity: 26, ac: true, baseFare: 3800, perKmRate: 35, rating: 4.2, reviewCount: 40, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "munnar" }),
  v({ id: "mini-bus-exp-09", categoryId: "mini-bus", operatorName: "Periyar Valley Travels", name: "Mini Bus (20 Seater)", image: IMG.miniBus, seatingCapacity: 20, ac: false, baseFare: 2900, perKmRate: 29, rating: 3.9, reviewCount: 22, amenities: ["Music System"], cancellation: "non_refundable", pickupLocationId: "alappuzha" }),
  // ---------------- Bus (new category) ----------------
  v({ id: "bus-exp-01", categoryId: "bus", operatorName: "Southern Cross Coaches", name: "Seater Bus (40 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 40, ac: false, baseFare: 3200, perKmRate: 28, rating: 4.1, reviewCount: 50, amenities: ["Music System"], cancellation: "non_refundable", pickupLocationId: "wayanad" }),
  v({ id: "bus-exp-02", categoryId: "bus", operatorName: "Highway Kings Travels", name: "Seater Bus (45 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 45, ac: true, baseFare: 3800, perKmRate: 30, rating: 4.3, reviewCount: 60, amenities: ["AC", "Music System"], cancellation: "non_refundable", pickupLocationId: "trivandrum" }),
  v({ id: "bus-exp-03", categoryId: "bus", operatorName: "KSRTC", name: "Seater Bus (42 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 42, ac: false, baseFare: 2900, perKmRate: 25, rating: 4.0, reviewCount: 400, amenities: ["Music System"], cancellation: "non_refundable", pickupLocationId: "kozhikode" }),
  v({ id: "bus-exp-04", categoryId: "bus", operatorName: "Vembanad Transports", name: "Seater Bus (35 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 35, ac: false, baseFare: 3000, perKmRate: 26, rating: 4.2, reviewCount: 30, amenities: ["Music System"], cancellation: "non_refundable", pickupLocationId: "kollam" }),
  v({ id: "bus-exp-05", categoryId: "bus", operatorName: "Coastal Express Travels", name: "Seater Bus (44 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 44, ac: true, baseFare: 3900, perKmRate: 31, rating: 4.4, reviewCount: 70, amenities: ["AC", "Music System"], cancellation: "non_refundable", pickupLocationId: "kottayam" }),
  v({ id: "bus-exp-06", categoryId: "bus", operatorName: "KSRTC", name: "Seater Bus (40 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 40, ac: false, baseFare: 2800, perKmRate: 24, rating: 4.1, reviewCount: 380, amenities: ["Music System"], cancellation: "non_refundable", pickupLocationId: "thrissur" }),
  v({ id: "bus-exp-07", categoryId: "bus", operatorName: "Malabar Motors", name: "Seater Bus (38 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 38, ac: false, baseFare: 3100, perKmRate: 27, rating: 4.0, reviewCount: 22, amenities: ["Music System"], cancellation: "non_refundable", pickupLocationId: "kannur" }),
  v({ id: "bus-exp-08", categoryId: "bus", operatorName: "Sabarimala Yatra Travels", name: "Seater Bus (45 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 45, ac: true, baseFare: 3700, perKmRate: 29, rating: 4.5, reviewCount: 140, amenities: ["AC", "Music System"], cancellation: "non_refundable", pickupLocationId: "palakkad" }),
  v({ id: "bus-exp-09", categoryId: "bus", operatorName: "Hilltop Cab Co.", name: "Seater Bus (36 Seater)", image: IMG.nonAcSleeper, seatingCapacity: 36, ac: false, baseFare: 3300, perKmRate: 28, rating: 4.2, reviewCount: 40, amenities: ["Music System"], cancellation: "non_refundable", pickupLocationId: "kasaragod" }),
  // ---------------- Tempo Traveller (expansion) ----------------
  v({ id: "tempo-exp-01", categoryId: "tempo-traveller", operatorName: "City Linkers", name: "Tempo Traveller (15 Seater)", image: IMG.tempo, seatingCapacity: 15, ac: true, baseFare: 1800, perKmRate: 26, rating: 4.3, reviewCount: 50, amenities: ["AC", "Pushback Seats"], cancellation: "non_refundable", pickupLocationId: "kochi" }),
  v({ id: "tempo-exp-02", categoryId: "tempo-traveller", operatorName: "Urban Cruises", name: "Tempo Traveller (12 Seater)", image: IMG.tempo, seatingCapacity: 12, ac: true, baseFare: 1500, perKmRate: 24, rating: 4.1, reviewCount: 38, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "munnar" }),
  v({ id: "tempo-exp-03", categoryId: "tempo-traveller", operatorName: "Group Travel Kerala", name: "Tempo Traveller (17 Seater)", image: IMG.tempo, seatingCapacity: 17, ac: true, baseFare: 2000, perKmRate: 28, rating: 4.4, reviewCount: 88, amenities: ["AC", "Pushback Seats", "Music System"], cancellation: "non_refundable", pickupLocationId: "alappuzha" }),
  v({ id: "tempo-exp-04", categoryId: "tempo-traveller", operatorName: "Western Ghats Travels", name: "Tempo Traveller (13 Seater)", image: IMG.tempo, seatingCapacity: 13, ac: true, baseFare: 1600, perKmRate: 25, rating: 4.2, reviewCount: 44, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "wayanad" }),
  v({ id: "tempo-exp-05", categoryId: "tempo-traveller", operatorName: "Blue Nilgiri Travels", name: "Tempo Traveller (16 Seater)", image: IMG.tempo, seatingCapacity: 16, ac: true, baseFare: 1900, perKmRate: 27, rating: 4.5, reviewCount: 60, amenities: ["AC", "Pushback Seats"], cancellation: "non_refundable", pickupLocationId: "trivandrum" }),
  v({ id: "tempo-exp-06", categoryId: "tempo-traveller", operatorName: "North Malabar Tourist Cars", name: "Tempo Traveller (12 Seater)", image: IMG.tempo, seatingCapacity: 12, ac: true, baseFare: 1450, perKmRate: 23, rating: 4.0, reviewCount: 28, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "kozhikode" }),
  v({ id: "tempo-exp-07", categoryId: "tempo-traveller", operatorName: "Sunrise Group Travels", name: "Tempo Traveller (14 Seater)", image: IMG.tempo, seatingCapacity: 14, ac: true, baseFare: 1700, perKmRate: 25, rating: 4.3, reviewCount: 48, amenities: ["AC", "Music System"], cancellation: "non_refundable", pickupLocationId: "kannur" }),
  v({ id: "tempo-exp-08", categoryId: "tempo-traveller", operatorName: "Sabarimala Yatra Travels", name: "Tempo Traveller (17 Seater)", image: IMG.tempo, seatingCapacity: 17, ac: true, baseFare: 2100, perKmRate: 29, rating: 4.6, reviewCount: 130, amenities: ["AC", "Pushback Seats"], cancellation: "non_refundable", pickupLocationId: "kollam" }),
  v({ id: "tempo-exp-09", categoryId: "tempo-traveller", operatorName: "Kerala Pilgrim Cabs", name: "Tempo Traveller (15 Seater)", image: IMG.tempo, seatingCapacity: 15, ac: true, baseFare: 1850, perKmRate: 26, rating: 4.4, reviewCount: 75, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "kottayam" }),
  // ---------------- MUV (new category) ----------------
  v({ id: "muv-exp-01", categoryId: "muv", operatorName: "Kerala Drive Rentals", name: "Toyota Innova Crysta (MUV)", image: IMG.suv, seatingCapacity: 7, luggageCapacity: "4 large bags", ac: true, baseFare: 950, perKmRate: 19, rating: 4.7, reviewCount: 200, amenities: ["AC", "Charging Point", "Extra Legroom"], cancellation: "free", freeCancellationHoursBeforePickup: 12, pickupLocationId: "thrissur" }),
  v({ id: "muv-exp-02", categoryId: "muv", operatorName: "Western Ghats Travels", name: "Maruti Ertiga (MUV)", image: IMG.suv, seatingCapacity: 7, luggageCapacity: "3 large bags", ac: true, baseFare: 800, perKmRate: 18, rating: 4.5, reviewCount: 160, amenities: ["AC", "Charging Point"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "palakkad" }),
  v({ id: "muv-exp-03", categoryId: "muv", operatorName: "Backwater Cabs", name: "Toyota Innova (MUV)", image: IMG.suv, seatingCapacity: 8, luggageCapacity: "4 large bags", ac: true, baseFare: 1000, perKmRate: 20, rating: 4.6, reviewCount: 110, amenities: ["AC", "Extra Legroom"], cancellation: "free", freeCancellationHoursBeforePickup: 12, pickupLocationId: "kannur" }),
  v({ id: "muv-exp-04", categoryId: "muv", operatorName: "Prestige Chauffeurs", name: "Kia Carens (MUV)", image: IMG.suv, seatingCapacity: 7, luggageCapacity: "3 large bags", ac: true, baseFare: 900, perKmRate: 19, rating: 4.8, reviewCount: 70, amenities: ["AC", "Leather Seats"], cancellation: "free", freeCancellationHoursBeforePickup: 24, pickupLocationId: "kasaragod" }),
  v({ id: "muv-exp-05", categoryId: "muv", operatorName: "Hilltop Cab Co.", name: "Mahindra Marazzo (MUV)", image: IMG.suv, seatingCapacity: 8, luggageCapacity: "3 large bags", ac: true, baseFare: 850, perKmRate: 18, rating: 4.3, reviewCount: 50, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "kochi" }),
  v({ id: "muv-exp-06", categoryId: "muv", operatorName: "Coastal Express Travels", name: "Toyota Innova Crysta (MUV)", image: IMG.suv, seatingCapacity: 7, luggageCapacity: "4 large bags", ac: true, baseFare: 980, perKmRate: 19, rating: 4.6, reviewCount: 90, amenities: ["AC", "Charging Point", "Extra Legroom"], cancellation: "free", freeCancellationHoursBeforePickup: 12, pickupLocationId: "munnar" }),
  v({ id: "muv-exp-07", categoryId: "muv", operatorName: "North Malabar Tourist Cars", name: "Maruti Ertiga (MUV)", image: IMG.suv, seatingCapacity: 7, luggageCapacity: "3 large bags", ac: true, baseFare: 770, perKmRate: 17, rating: 4.2, reviewCount: 40, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "alappuzha" }),
  v({ id: "muv-exp-08", categoryId: "muv", operatorName: "Vembanad Transports", name: "Kia Carens (MUV)", image: IMG.suv, seatingCapacity: 9, luggageCapacity: "4 large bags", ac: true, baseFare: 1100, perKmRate: 21, rating: 4.4, reviewCount: 55, amenities: ["AC", "Leather Seats"], cancellation: "free", freeCancellationHoursBeforePickup: 12, pickupLocationId: "wayanad" }),
  v({ id: "muv-exp-09", categoryId: "muv", operatorName: "Kerala Pilgrim Cabs", name: "Toyota Innova (MUV)", image: IMG.suv, seatingCapacity: 8, luggageCapacity: "4 large bags", ac: true, baseFare: 1050, perKmRate: 20, rating: 4.6, reviewCount: 130, amenities: ["AC", "Extra Legroom"], cancellation: "free", freeCancellationHoursBeforePickup: 12, pickupLocationId: "trivandrum" }),
  // ---------------- SUV (new category) ----------------
  v({ id: "suv-exp-01", categoryId: "suv", operatorName: "Kerala Drive Rentals", name: "Maruti Grand Vitara (SUV)", image: IMG.suv, seatingCapacity: 6, luggageCapacity: "3 large bags", ac: true, baseFare: 850, perKmRate: 19, rating: 4.6, reviewCount: 140, amenities: ["AC", "Music System", "Charging Point"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "kozhikode" }),
  v({ id: "suv-exp-02", categoryId: "suv", operatorName: "Western Ghats Travels", name: "Hyundai Creta (SUV)", image: IMG.suv, seatingCapacity: 5, luggageCapacity: "2 large bags", ac: true, baseFare: 800, perKmRate: 18, rating: 4.7, reviewCount: 180, amenities: ["AC", "Charging Point"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "kollam" }),
  v({ id: "suv-exp-03", categoryId: "suv", operatorName: "Backwater Cabs", name: "Mahindra XUV700 (SUV)", image: IMG.suv, seatingCapacity: 7, luggageCapacity: "4 large bags", ac: true, baseFare: 1000, perKmRate: 21, rating: 4.5, reviewCount: 95, amenities: ["AC", "Leather Seats"], cancellation: "free", freeCancellationHoursBeforePickup: 12, pickupLocationId: "kottayam" }),
  v({ id: "suv-exp-04", categoryId: "suv", operatorName: "City Cab Services", name: "Tata Harrier (SUV)", image: IMG.suv, seatingCapacity: 5, luggageCapacity: "3 large bags", ac: true, baseFare: 950, perKmRate: 20, rating: 4.4, reviewCount: 130, amenities: ["AC", "Music System"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "thrissur" }),
  v({ id: "suv-exp-05", categoryId: "suv", operatorName: "Prestige Chauffeurs", name: "Toyota Fortuner (SUV)", image: IMG.suv, seatingCapacity: 7, luggageCapacity: "4 large bags", ac: true, baseFare: 1300, perKmRate: 24, rating: 4.9, reviewCount: 60, amenities: ["AC", "Leather Seats", "Charging Point"], cancellation: "free", freeCancellationHoursBeforePickup: 24, pickupLocationId: "palakkad" }),
  v({ id: "suv-exp-06", categoryId: "suv", operatorName: "Hilltop Cab Co.", name: "Hyundai Creta (SUV)", image: IMG.suv, seatingCapacity: 5, luggageCapacity: "2 large bags", ac: true, baseFare: 780, perKmRate: 17, rating: 4.3, reviewCount: 50, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "kannur" }),
  v({ id: "suv-exp-07", categoryId: "suv", operatorName: "Spice Coast Travels", name: "Mahindra Scorpio (SUV)", image: IMG.suv, seatingCapacity: 7, luggageCapacity: "3 large bags", ac: true, baseFare: 900, perKmRate: 19, rating: 4.2, reviewCount: 45, amenities: ["AC", "Music System"], cancellation: "non_refundable", pickupLocationId: "kasaragod" }),
  v({ id: "suv-exp-08", categoryId: "suv", operatorName: "Malabar Motors", name: "Maruti Grand Vitara (SUV)", image: IMG.suv, seatingCapacity: 6, luggageCapacity: "3 large bags", ac: true, baseFare: 870, perKmRate: 19, rating: 4.4, reviewCount: 70, amenities: ["AC", "Charging Point"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "munnar" }),
  v({ id: "suv-exp-09", categoryId: "suv", operatorName: "Silver Line Tempo Services", name: "Hyundai Creta (SUV)", image: IMG.suv, seatingCapacity: 5, luggageCapacity: "2 large bags", ac: true, baseFare: 810, perKmRate: 18, rating: 4.1, reviewCount: 38, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "wayanad" }),
  // ---------------- Sedan (new category) ----------------
  v({ id: "sedan-exp-01", categoryId: "sedan", operatorName: "Kerala Drive Rentals", name: "Honda City (Sedan)", image: IMG.sedan, seatingCapacity: 4, luggageCapacity: "2 medium bags", ac: true, baseFare: 650, perKmRate: 16, rating: 4.5, reviewCount: 160, amenities: ["AC", "Music System"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "trivandrum" }),
  v({ id: "sedan-exp-02", categoryId: "sedan", operatorName: "City Cab Services", name: "Hyundai Verna (Sedan)", image: IMG.sedan, seatingCapacity: 5, luggageCapacity: "2 medium bags", ac: true, baseFare: 700, perKmRate: 17, rating: 4.6, reviewCount: 200, amenities: ["AC", "Charging Point"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "kozhikode" }),
  v({ id: "sedan-exp-03", categoryId: "sedan", operatorName: "Backwater Cabs", name: "Maruti Ciaz (Sedan)", image: IMG.sedan, seatingCapacity: 4, luggageCapacity: "2 medium bags", ac: true, baseFare: 620, perKmRate: 15, rating: 4.4, reviewCount: 90, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "kollam" }),
  v({ id: "sedan-exp-04", categoryId: "sedan", operatorName: "Spice Coast Travels", name: "Skoda Slavia (Sedan)", image: IMG.sedan, seatingCapacity: 5, luggageCapacity: "2 medium bags", ac: true, baseFare: 680, perKmRate: 16, rating: 4.3, reviewCount: 60, amenities: ["AC", "Music System"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "kottayam" }),
  v({ id: "sedan-exp-05", categoryId: "sedan", operatorName: "Prestige Chauffeurs", name: "Honda City (Sedan, Chauffeur)", image: IMG.sedan, seatingCapacity: 4, luggageCapacity: "2 medium bags", ac: true, baseFare: 750, perKmRate: 18, rating: 4.8, reviewCount: 50, amenities: ["AC", "Leather Seats"], cancellation: "free", freeCancellationHoursBeforePickup: 24, pickupLocationId: "thrissur" }),
  v({ id: "sedan-exp-06", categoryId: "sedan", operatorName: "Malabar Motors", name: "Hyundai Verna (Sedan)", image: IMG.sedan, seatingCapacity: 5, luggageCapacity: "2 medium bags", ac: true, baseFare: 660, perKmRate: 16, rating: 4.2, reviewCount: 55, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "kannur" }),
  v({ id: "sedan-exp-07", categoryId: "sedan", operatorName: "Silver Line Tempo Services", name: "Maruti Ciaz (Sedan)", image: IMG.sedan, seatingCapacity: 4, luggageCapacity: "2 medium bags", ac: true, baseFare: 600, perKmRate: 15, rating: 4.1, reviewCount: 40, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "palakkad" }),
  v({ id: "sedan-exp-08", categoryId: "sedan", operatorName: "Western Ghats Travels", name: "Skoda Slavia (Sedan)", image: IMG.sedan, seatingCapacity: 5, luggageCapacity: "2 medium bags", ac: true, baseFare: 690, perKmRate: 17, rating: 4.5, reviewCount: 80, amenities: ["AC", "Music System"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "kasaragod" }),
  v({ id: "sedan-exp-09", categoryId: "sedan", operatorName: "Kerala Pilgrim Cabs", name: "Honda City (Sedan)", image: IMG.sedan, seatingCapacity: 4, luggageCapacity: "2 medium bags", ac: true, baseFare: 640, perKmRate: 16, rating: 4.3, reviewCount: 95, amenities: ["AC"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "munnar" }),
  // ---------------- Hatchback (new category) ----------------
  v({ id: "hatchback-exp-01", categoryId: "hatchback", operatorName: "City Cab Services", name: "Maruti Swift (Hatchback)", image: IMG.sedan, seatingCapacity: 4, luggageCapacity: "1 medium bag", ac: true, baseFare: 400, perKmRate: 12, rating: 4.5, reviewCount: 300, amenities: ["AC"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "kochi" }),
  v({ id: "hatchback-exp-02", categoryId: "hatchback", operatorName: "Backwater Cabs", name: "Hyundai i20 (Hatchback)", image: IMG.sedan, seatingCapacity: 5, luggageCapacity: "2 medium bags", ac: true, baseFare: 450, perKmRate: 13, rating: 4.4, reviewCount: 150, amenities: ["AC", "Music System"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "alappuzha" }),
  v({ id: "hatchback-exp-03", categoryId: "hatchback", operatorName: "Kerala Drive Rentals", name: "Maruti Baleno (Hatchback)", image: IMG.sedan, seatingCapacity: 4, luggageCapacity: "1 medium bag", ac: true, baseFare: 420, perKmRate: 12, rating: 4.6, reviewCount: 220, amenities: ["AC", "Charging Point"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "munnar" }),
  v({ id: "hatchback-exp-04", categoryId: "hatchback", operatorName: "Spice Coast Travels", name: "Tata Tiago (Hatchback)", image: IMG.sedan, seatingCapacity: 4, luggageCapacity: "1 medium bag", ac: false, baseFare: 380, perKmRate: 11, rating: 4.1, reviewCount: 60, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "wayanad" }),
  v({ id: "hatchback-exp-05", categoryId: "hatchback", operatorName: "Silver Line Tempo Services", name: "Hyundai i20 (Hatchback)", image: IMG.sedan, seatingCapacity: 5, luggageCapacity: "2 medium bags", ac: true, baseFare: 430, perKmRate: 13, rating: 4.2, reviewCount: 50, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "kozhikode" }),
  v({ id: "hatchback-exp-06", categoryId: "hatchback", operatorName: "Malabar Motors", name: "Maruti Swift (Hatchback)", image: IMG.sedan, seatingCapacity: 4, luggageCapacity: "1 medium bag", ac: true, baseFare: 410, perKmRate: 12, rating: 4.3, reviewCount: 85, amenities: ["AC", "Music System"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "kannur" }),
  v({ id: "hatchback-exp-07", categoryId: "hatchback", operatorName: "Western Ghats Travels", name: "Tata Tiago (Hatchback)", image: IMG.sedan, seatingCapacity: 4, luggageCapacity: "1 medium bag", ac: false, baseFare: 370, perKmRate: 11, rating: 4.0, reviewCount: 45, amenities: ["AC"], cancellation: "non_refundable", pickupLocationId: "kasaragod" }),
  v({ id: "hatchback-exp-08", categoryId: "hatchback", operatorName: "Urban Cruises", name: "Maruti Baleno (Hatchback)", image: IMG.sedan, seatingCapacity: 5, luggageCapacity: "2 medium bags", ac: true, baseFare: 440, perKmRate: 13, rating: 4.3, reviewCount: 70, amenities: ["AC", "Charging Point"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "kollam" }),
  v({ id: "hatchback-exp-09", categoryId: "hatchback", operatorName: "Kerala Pilgrim Cabs", name: "Hyundai i20 (Hatchback)", image: IMG.sedan, seatingCapacity: 4, luggageCapacity: "1 medium bag", ac: true, baseFare: 400, perKmRate: 12, rating: 4.2, reviewCount: 55, amenities: ["AC"], cancellation: "free", freeCancellationHoursBeforePickup: 6, pickupLocationId: "kottayam" }),
];

export function getVehicleById(vehicleId: string): VehicleListing | null {
  return MOCK_VEHICLES.find((v) => v.id === vehicleId) ?? null;
}

export function getVehiclesByCategory(categoryId: string): VehicleListing[] {
  return MOCK_VEHICLES.filter((v) => v.categoryId === categoryId);
}

// ─────────────────────────────────────────────────────────────
// KSRTC — a deliberately separate mock service model, NOT a
// relabeled VehicleListing. See lib/vehicle-booking-api.ts for why.
// ─────────────────────────────────────────────────────────────

export interface KsrtcService {
  id: string;
  busType: string;
  departureLocationId: string;
  arrivalLocationId: string;
  departureTime: string;
  arrivalTime: string;
  farePerSeat: number;
  totalSeats: number;
  availableSeats: number;
  serviceConditions: string[];
}

function ksrtc(input: Omit<KsrtcService, "serviceConditions"> & { serviceConditions?: string[] }): KsrtcService {
  return {
    serviceConditions: ["Fixed departure time — no waiting for latecomers", "Online cancellation up to 2 hours before departure", "No meal included"],
    ...input,
  };
}

export const MOCK_KSRTC_SERVICES: KsrtcService[] = [
  ksrtc({
    id: "ksrtc-garuda-001",
    busType: "Garuda Maharaja (AC Volvo)",
    departureLocationId: "kochi",
    arrivalLocationId: "munnar",
    departureTime: "06:30",
    arrivalTime: "10:15",
    farePerSeat: 420,
    totalSeats: 36,
    availableSeats: 14,
  }),
  ksrtc({
    id: "ksrtc-superfast-002",
    busType: "Super Fast",
    departureLocationId: "kochi",
    arrivalLocationId: "munnar",
    departureTime: "08:00",
    arrivalTime: "12:30",
    farePerSeat: 210,
    totalSeats: 48,
    availableSeats: 31,
  }),
  ksrtc({
    id: "ksrtc-ordinary-003",
    busType: "Ordinary",
    departureLocationId: "kochi",
    arrivalLocationId: "munnar",
    departureTime: "11:15",
    arrivalTime: "16:40",
    farePerSeat: 135,
    totalSeats: 52,
    availableSeats: 47,
    serviceConditions: ["Fixed departure time — no waiting for latecomers", "Online cancellation up to 2 hours before departure", "No meal included", "No reclining seats"],
  }),
  ksrtc({
    id: "ksrtc-garuda-004",
    busType: "Garuda Maharaja (AC Volvo)",
    departureLocationId: "kochi",
    arrivalLocationId: "kovalam",
    departureTime: "07:00",
    arrivalTime: "13:30",
    farePerSeat: 560,
    totalSeats: 36,
    availableSeats: 9,
  }),
  ksrtc({
    id: "ksrtc-superfast-005",
    busType: "Super Fast",
    departureLocationId: "kochi",
    arrivalLocationId: "wayanad",
    departureTime: "09:30",
    arrivalTime: "15:45",
    farePerSeat: 380,
    totalSeats: 48,
    availableSeats: 22,
  }),
  ksrtc({
    id: "ksrtc-superfast-006",
    busType: "Super Fast",
    departureLocationId: "kochi",
    arrivalLocationId: "alappuzha",
    departureTime: "10:00",
    arrivalTime: "11:30",
    farePerSeat: 95,
    totalSeats: 48,
    availableSeats: 40,
  }),
];

// ─────────────────────────────────────────────────────────────
// Demo KSRTC timetable — generated, deterministic services on the
// popular Kerala routes (both directions), so most pickup/drop pairs in
// VEHICLE_LOCATIONS return results instead of an empty list. Distances
// come from computeDistanceKm; fares and durations from the per-bus-type
// profile below. Route directions already covered by the hand-written
// services above are skipped.
// ─────────────────────────────────────────────────────────────

const KSRTC_ROUTE_PAIRS: [string, string][] = [
  ["kochi", "munnar"], ["kochi", "thekkady"], ["kochi", "alappuzha"], ["kochi", "kovalam"],
  ["kochi", "trivandrum"], ["kochi", "kozhikode"], ["kochi", "thrissur"], ["kochi", "kottayam"],
  ["kochi", "wayanad"], ["kochi", "palakkad"], ["kochi", "kannur"], ["kochi", "kollam"],
  ["trivandrum", "kollam"], ["trivandrum", "alappuzha"], ["trivandrum", "kottayam"], ["trivandrum", "thekkady"],
  ["trivandrum", "kozhikode"], ["trivandrum", "kovalam"], ["alappuzha", "kottayam"], ["alappuzha", "kollam"],
  ["kottayam", "thekkady"], ["kottayam", "munnar"], ["munnar", "thekkady"], ["thrissur", "palakkad"],
  ["thrissur", "kozhikode"], ["kozhikode", "wayanad"], ["kozhikode", "kannur"], ["kannur", "kasaragod"],
  ["kannur", "wayanad"], ["kozhikode", "kasaragod"], ["palakkad", "kozhikode"],
];

/** Hill-station ends run slower on ghat roads. */
const KSRTC_HILL_STOPS = new Set(["munnar", "thekkady", "wayanad"]);

const KSRTC_DEMO_PROFILES = [
  { busType: "Garuda Maharaja (AC Volvo)", farePerKm: 2.6, kmph: 48, totalSeats: 36, departure: "06:00", minFare: 150 },
  { busType: "Super Fast", farePerKm: 1.25, kmph: 42, totalSeats: 48, departure: "09:15", minFare: 60 },
  { busType: "Fast Passenger", farePerKm: 1.0, kmph: 36, totalSeats: 50, departure: "14:30", minFare: 45 },
  { busType: "Super Deluxe Night Service", farePerKm: 1.6, kmph: 45, totalSeats: 40, departure: "21:30", minFare: 120 },
];

function ksrtcSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) h = (h * 31 + input.charCodeAt(i)) >>> 0;
  return h;
}

function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = (h * 60 + m + minutes) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function buildDemoKsrtcTimetable(existing: KsrtcService[]): KsrtcService[] {
  const covered = new Set(existing.map((s) => `${s.departureLocationId}>${s.arrivalLocationId}`));
  const services: KsrtcService[] = [];
  for (const [a, b] of KSRTC_ROUTE_PAIRS) {
    for (const [from, to] of [[a, b], [b, a]] as const) {
      if (covered.has(`${from}>${to}`)) continue;
      const km = computeDistanceKm(from, to);
      const hill = KSRTC_HILL_STOPS.has(from) || KSRTC_HILL_STOPS.has(to);
      // Short hops (< 120 km) don't get an overnight service.
      const profiles = km < 120 ? KSRTC_DEMO_PROFILES.slice(0, 3) : KSRTC_DEMO_PROFILES;
      profiles.forEach((p, idx) => {
        const id = `ksrtc-demo-${from}-${to}-${idx + 1}`;
        const seed = ksrtcSeed(id);
        const speed = hill ? p.kmph * 0.8 : p.kmph;
        const durationMin = Math.round(((km / speed) * 60) / 5) * 5;
        // Stagger departures per route so every route doesn't leave at the same minute.
        const departureTime = addMinutesToTime(p.departure, (seed % 7) * 10);
        services.push(
          ksrtc({
            id,
            busType: p.busType,
            departureLocationId: from,
            arrivalLocationId: to,
            departureTime,
            arrivalTime: addMinutesToTime(departureTime, durationMin),
            farePerSeat: Math.max(p.minFare, Math.round((km * p.farePerKm) / 5) * 5),
            totalSeats: p.totalSeats,
            availableSeats: 3 + (seed % (p.totalSeats - 5)),
          })
        );
      });
    }
  }
  return services;
}

MOCK_KSRTC_SERVICES.push(...buildDemoKsrtcTimetable(MOCK_KSRTC_SERVICES));

export function getKsrtcServiceById(serviceId: string): KsrtcService | null {
  return MOCK_KSRTC_SERVICES.find((s) => s.id === serviceId) ?? null;
}
