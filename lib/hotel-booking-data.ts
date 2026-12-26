/**
 * Standalone Hotel Booking — MOCK catalog (Phase 1, frontend-only).
 *
 * This is a deliberately separate dataset from lib/mock-hotel-catalog.ts
 * (which belongs to the Trip Builder's per-destination Hotel flow). The two
 * are intentionally not shared: the standalone "Book a single service"
 * flow has its own booking lifecycle and must not be coupled to Trip
 * Builder state. See lib/hotel-booking-api.ts for the repository
 * functions that read this data — pages should call that module, never
 * this one directly, so a future real backend swap touches one file.
 *
 * Every record here is synthetic. `isMock: true` is threaded through the
 * API layer's responses (not this file) so nothing downstream can forget
 * it's demo data.
 */

import { MORE_PLACES, familyRoomPrice, type PlaceImage, type StayKind } from "./more-places";

export type CancellationTerms = "free" | "non_refundable";
export type MealPlan = "room_only" | "breakfast_included" | "half_board";
export type PropertyType = "Hotel" | "Resort" | "Villa" | "Homestay";

export interface HotelDestination {
  id: string;
  name: string;
  region: string;
  heroImage: string;
}

export interface HotelRoomOption {
  id: string;
  hotelId: string;
  name: string;
  image: string;
  bedType: string;
  maxGuests: number;
  amenities: string[];
  mealPlan: MealPlan;
  pricePerNight: number;
  cancellation: CancellationTerms;
  /** Only meaningful when cancellation === "free" — days before check-in
   *  after which the stay becomes non-refundable. */
  freeCancellationDaysBeforeCheckIn?: number;
  availableRooms: number;
}

export interface HotelReview {
  author: string;
  rating: number;
  date: string;
  text: string;
}

export interface Hotel {
  id: string;
  destinationId: string;
  name: string;
  location: string;
  images: string[];
  starRating: number;
  /** 0–10 guest-review scale (the convention shown in search/filter UI). */
  guestRating: number;
  reviewCount: number;
  propertyType: PropertyType;
  description: string;
  amenities: string[];
  checkInTime: string;
  checkOutTime: string;
  reviews: HotelReview[];
  rooms: HotelRoomOption[];
}

export const HOTEL_DESTINATIONS: HotelDestination[] = [
  { id: "munnar", name: "Munnar", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1598091383021-15ddea10925d?auto=format&fit=crop&w=800&q=80" },
  { id: "thekkady", name: "Thekkady", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1609920658906-8223bd289001?auto=format&fit=crop&w=800&q=80" },
  { id: "kovalam", name: "Kovalam", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1540202404-a2f29016b523?auto=format&fit=crop&w=800&q=80" },
  { id: "alappuzha", name: "Alappuzha", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1593693411515-c20261bcad6e?auto=format&fit=crop&w=800&q=80" },
  { id: "wayanad", name: "Wayanad", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=800&q=80" },
  { id: "kochi", name: "Kochi", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1583395363028-3e2ebf33ea5c?auto=format&fit=crop&w=800&q=80" },
  // Expansion — same 7 district-capital ids used by lib/kerala-locations.ts
  // and the 5 pilgrimage ids from lib/pilgrimage-destinations.ts, kept
  // recognizable across catalogs even though this standalone flow's
  // destination registry is independent of either.
  { id: "disc-kollam", name: "Kollam", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1593693411515-c20261bcad6e?auto=format&fit=crop&w=800&q=80" },
  { id: "disc-kumarakom", name: "Kumarakom", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1609766857041-ed402ea8069a?auto=format&fit=crop&w=800&q=80" },
  { id: "disc-palakkad", name: "Palakkad", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80" },
  { id: "disc-nilambur", name: "Nilambur", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=800&q=80" },
  { id: "disc-kozhikode", name: "Kozhikode", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1540202404-a2f29016b523?auto=format&fit=crop&w=800&q=80" },
  { id: "disc-kannur", name: "Kannur", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80" },
  { id: "disc-bekal", name: "Bekal", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80" },
  { id: "sabarimala", name: "Sabarimala", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1644773182204-f0bf03cae0cb?auto=format&fit=crop&w=800&q=80" },
  { id: "guruvayur", name: "Guruvayur", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1644773182204-f0bf03cae0cb?auto=format&fit=crop&w=800&q=80" },
  { id: "erumeli", name: "Erumeli", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1644773182204-f0bf03cae0cb?auto=format&fit=crop&w=800&q=80" },
  { id: "chottanikkara", name: "Chottanikkara", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1644773182204-f0bf03cae0cb?auto=format&fit=crop&w=800&q=80" },
  { id: "ambalapuzha", name: "Ambalapuzha", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1644773182204-f0bf03cae0cb?auto=format&fit=crop&w=800&q=80" },
  { id: "disc-varkala", name: "Varkala", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80" },
  { id: "disc-vagamon", name: "Vagamon", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1598091383021-15ddea10925d?auto=format&fit=crop&w=800&q=80" },
  { id: "disc-athirappilly", name: "Athirappilly", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=800&q=80" },
  { id: "disc-thrissur", name: "Thrissur", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80" },
  { id: "disc-pathanamthitta", name: "Pathanamthitta", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=800&q=80" },
  { id: "disc-thiruvananthapuram", name: "Thiruvananthapuram", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80" },
];

const IMG = {
  hillPool: "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1400&q=80",
  resortExterior: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=80",
  paddyPool: "https://images.unsplash.com/photo-1615460549969-36fa19521a4f?auto=format&fit=crop&w=1400&q=80",
  luxuryNight: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1400&q=80",
  cabanaDusk: "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?auto=format&fit=crop&w=1400&q=80",
  poolDusk: "https://images.unsplash.com/photo-1596436889106-be35e843f974?auto=format&fit=crop&w=1400&q=80",
  goldenTerrace: "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=1400&q=80",
  dining: "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?auto=format&fit=crop&w=1400&q=80",
  heritageFacade: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1400&q=80",
  backwaterHouseboat: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1400&q=80",
  beachfront: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=80",
  forestVilla: "https://images.unsplash.com/photo-1587061949409-02df41d5e562?auto=format&fit=crop&w=1400&q=80",
  roomKing: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=80",
  roomFamily: "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=80",
  roomTwin: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1000&q=80",
  roomSuite: "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1000&q=80",
  budgetRoom: "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1400&q=80",
  marinaFront: "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1400&q=80",
  beachfrontBudget: "https://images.unsplash.com/photo-1711192702535-eac61a78ecb0?auto=format&fit=crop&w=1400&q=80",
};

const AMENITY_POOLS: Record<string, string[]> = {
  full: ["Wi-Fi", "Parking", "Pool", "Restaurant", "Breakfast", "AC", "Room Service", "Power Backup", "Laundry"],
  mid: ["Wi-Fi", "Parking", "Restaurant", "Breakfast", "AC"],
  simple: ["Wi-Fi", "Parking", "Fan Cooled"],
};

function room(
  hotelId: string,
  idx: number,
  overrides: Partial<HotelRoomOption> & Pick<HotelRoomOption, "name" | "bedType" | "maxGuests" | "pricePerNight" | "image" | "mealPlan" | "cancellation">
): HotelRoomOption {
  return {
    id: `${hotelId}-room-${idx}`,
    hotelId,
    amenities: ["AC", "Wi-Fi"],
    availableRooms: 4,
    freeCancellationDaysBeforeCheckIn: overrides.cancellation === "free" ? 2 : undefined,
    ...overrides,
  };
}

function makeHotel(input: {
  id: string;
  destinationId: string;
  name: string;
  propertyType: PropertyType;
  distanceLabel: string;
  starRating: number;
  guestRating: number;
  reviewCount: number;
  description: string;
  amenityPool: keyof typeof AMENITY_POOLS;
  images: string[];
  rooms: HotelRoomOption[];
}): Hotel {
  const destination = HOTEL_DESTINATIONS.find((d) => d.id === input.destinationId)!;
  return {
    id: input.id,
    destinationId: input.destinationId,
    name: input.name,
    location: `${destination.name}, ${destination.region} · ${input.distanceLabel}`,
    images: input.images,
    starRating: input.starRating,
    guestRating: input.guestRating,
    reviewCount: input.reviewCount,
    propertyType: input.propertyType,
    description: input.description,
    amenities: AMENITY_POOLS[input.amenityPool],
    checkInTime: "2:00 PM",
    checkOutTime: "11:00 AM",
    reviews: [
      { author: "Arjun M.", rating: 5, date: "Sep 2026", text: "Absolutely stunning property, the views from the room were unreal." },
      { author: "Priya N.", rating: 4, date: "Aug 2026", text: "Great stay overall — breakfast spread was a highlight. Could use faster Wi-Fi." },
      { author: "Vishnu T.", rating: 5, date: "Jul 2026", text: "Staff went out of their way to help with a late check-in. Would book again." },
    ],
    rooms: input.rooms,
  };
}

// ---------- Six more destinations (lib/more-places.ts) ----------
function moreHotels(): Hotel[] {
  const image: Record<PlaceImage, string> = { beach: IMG.beachfront, hill: IMG.hillPool, forest: IMG.forestVilla, heritage: IMG.heritageFacade, town: IMG.resortExterior, lake: IMG.backwaterHouseboat, pool: IMG.poolDusk };
  const kind: Record<StayKind, PropertyType> = { Resort: "Resort", Hotel: "Hotel", Homestay: "Homestay", Heritage: "Villa" };
  return MORE_PLACES.flatMap((place) =>
    place.stays.map((stay, i) => {
      const id = `hb-${place.id.replace("disc-", "")}-${String(i + 1).padStart(2, "0")}`;
      const free = stay.tier !== "budget";
      return makeHotel({
        id,
        destinationId: place.id,
        name: stay.name,
        propertyType: kind[stay.kind],
        distanceLabel: stay.area,
        starRating: stay.tier === "premium" ? 5 : stay.tier === "mid" ? 4 : 2,
        guestRating: Math.round(stay.rating * 2 * 10) / 10,
        reviewCount: stay.reviews,
        description: stay.description,
        amenityPool: stay.tier === "premium" ? "full" : stay.tier === "mid" ? "mid" : "simple",
        images: [image[stay.image], IMG.dining],
        rooms: [
          room(id, 1, { name: stay.tier === "budget" ? "Standard Room" : `${stay.view} Room`, bedType: stay.tier === "budget" ? "2 Twin Beds" : "1 King Bed", maxGuests: 2, pricePerNight: stay.price, image: stay.tier === "budget" ? IMG.roomTwin : IMG.roomKing, mealPlan: stay.tier === "budget" ? "room_only" : "breakfast_included", cancellation: free ? "free" : "non_refundable" }),
          room(id, 2, { name: stay.tier === "premium" ? "Suite" : "Family Room", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: familyRoomPrice(stay), image: stay.tier === "premium" ? IMG.roomSuite : IMG.roomFamily, mealPlan: stay.tier === "premium" ? "half_board" : "breakfast_included", cancellation: free ? "free" : "non_refundable" }),
        ],
      });
    })
  );
}

export const MOCK_HOTELS: Hotel[] = [
  // ---------------- Munnar ----------------
  makeHotel({
    id: "mountain-mist-resort",
    destinationId: "munnar",
    name: "Mountain Mist Resort",
    propertyType: "Resort",
    distanceLabel: "2.5 km from town centre",
    starRating: 4,
    guestRating: 8.9,
    reviewCount: 214,
    description:
      "A hillside resort framed by tea estates, with an infinity-edge pool looking out over the Western Ghats.",
    amenityPool: "full",
    images: [IMG.hillPool, IMG.cabanaDusk, IMG.goldenTerrace, IMG.dining],
    rooms: [
      room("mountain-mist-resort", 1, { name: "Standard Twin Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 4800, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" }),
      room("mountain-mist-resort", 2, { name: "Deluxe Garden View", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 6200, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free", amenities: ["AC", "Wi-Fi", "Balcony"] }),
      room("mountain-mist-resort", 3, { name: "Family Luxury Suite", bedType: "1 King Bed + Sofa Bed", maxGuests: 4, pricePerNight: 9500, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "non_refundable", amenities: ["AC", "Wi-Fi", "Living Area"] }),
    ],
  }),
  makeHotel({
    id: "munnar-heritage-retreat",
    destinationId: "munnar",
    name: "Munnar Heritage Retreat",
    propertyType: "Homestay",
    distanceLabel: "3.6 km from town centre",
    starRating: 3,
    guestRating: 8.2,
    reviewCount: 96,
    description: "A colonial-era plantation bungalow converted into an intimate, family-run homestay among the tea gardens.",
    amenityPool: "mid",
    images: [IMG.heritageFacade, IMG.dining],
    rooms: [
      room("munnar-heritage-retreat", 1, { name: "Heritage Twin Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 3200, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" }),
      room("munnar-heritage-retreat", 2, { name: "Planter's Suite", bedType: "1 Queen Bed", maxGuests: 3, pricePerNight: 4500, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "non_refundable" }),
    ],
  }),
  makeHotel({
    id: "cloud-nine-luxury-resort",
    destinationId: "munnar",
    name: "Cloud Nine Luxury Resort",
    propertyType: "Resort",
    distanceLabel: "4.8 km from town centre",
    starRating: 5,
    guestRating: 9.4,
    reviewCount: 61,
    description: "A luxury hillside resort above the cloud line, with private-pool villas and a spa overlooking the tea valley.",
    amenityPool: "full",
    images: [IMG.hillPool, IMG.goldenTerrace, IMG.poolDusk],
    rooms: [
      room("cloud-nine-luxury-resort", 1, { name: "Valley View Villa", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 9500, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }),
      room("cloud-nine-luxury-resort", 2, { name: "Cloud-Line Luxury Suite", bedType: "1 King Bed + Sofa Bed", maxGuests: 3, pricePerNight: 14500, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "free", amenities: ["AC", "Wi-Fi", "Living Area", "Butler Service"] }),
    ],
  }),

  // ---------------- Thekkady ----------------
  makeHotel({
    id: "periyar-woods-homestay",
    destinationId: "thekkady",
    name: "Periyar Woods Homestay",
    propertyType: "Homestay",
    distanceLabel: "1.8 km from Periyar reserve",
    starRating: 3,
    guestRating: 8.6,
    reviewCount: 142,
    description: "A quiet forest-edge homestay a short walk from the Periyar Tiger Reserve gate, run by a local family.",
    amenityPool: "mid",
    images: [IMG.forestVilla, IMG.dining],
    rooms: [
      room("periyar-woods-homestay", 1, { name: "Garden View Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 2800, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" }),
      room("periyar-woods-homestay", 2, { name: "Family Room", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 4200, image: IMG.roomFamily, mealPlan: "half_board", cancellation: "free" }),
    ],
  }),
  makeHotel({
    id: "spice-hills-resort",
    destinationId: "thekkady",
    name: "Spice Hills Resort",
    propertyType: "Resort",
    distanceLabel: "4.2 km from Periyar reserve",
    starRating: 4,
    guestRating: 8.4,
    reviewCount: 178,
    description: "Set inside a working spice plantation, with guided walks and a pool overlooking the hills.",
    amenityPool: "full",
    images: [IMG.resortExterior, IMG.poolDusk],
    rooms: [
      room("spice-hills-resort", 1, { name: "Plantation View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 5400, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }),
      room("spice-hills-resort", 2, { name: "Deluxe Suite", bedType: "1 King Bed + Sofa Bed", maxGuests: 3, pricePerNight: 7800, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "non_refundable" }),
    ],
  }),
  makeHotel({
    id: "cardamom-county-luxury-resort",
    destinationId: "thekkady",
    name: "Cardamom County Luxury Resort",
    propertyType: "Resort",
    distanceLabel: "3.5 km from Periyar reserve",
    starRating: 5,
    guestRating: 9.3,
    reviewCount: 49,
    description: "A luxury plantation resort with private pool cottages set inside a working cardamom and pepper estate.",
    amenityPool: "full",
    images: [IMG.resortExterior, IMG.poolDusk, IMG.dining],
    rooms: [
      room("cardamom-county-luxury-resort", 1, { name: "Plantation View Cottage", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 8800, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }),
      room("cardamom-county-luxury-resort", 2, { name: "Plantation Luxury Suite", bedType: "1 King Bed + Sofa Bed", maxGuests: 3, pricePerNight: 13500, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "free" }),
    ],
  }),

  // ---------------- Kovalam ----------------
  makeHotel({
    id: "fragrant-nature-resort",
    destinationId: "kovalam",
    name: "Fragrant Nature Resort",
    propertyType: "Resort",
    distanceLabel: "600 m from Lighthouse Beach",
    starRating: 5,
    guestRating: 9.1,
    reviewCount: 326,
    description: "A beachfront resort steps from Kovalam's Lighthouse Beach, with sea-facing rooms and an open-air dining deck.",
    amenityPool: "full",
    images: [IMG.beachfront, IMG.poolDusk, IMG.dining],
    rooms: [
      room("fragrant-nature-resort", 1, { name: "Deluxe Garden View", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 8400, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }),
      room("fragrant-nature-resort", 2, { name: "Sea View Suite", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 12500, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "free" }),
    ],
  }),
  makeHotel({
    id: "coconut-grove-villas",
    destinationId: "kovalam",
    name: "Coconut Grove Villas",
    propertyType: "Villa",
    distanceLabel: "1.2 km from Lighthouse Beach",
    starRating: 4,
    guestRating: 8.7,
    reviewCount: 110,
    description: "Private villas set among coconut groves, a short walk from the beach, each with its own plunge pool.",
    amenityPool: "full",
    images: [IMG.forestVilla, IMG.poolDusk],
    rooms: [
      room("coconut-grove-villas", 1, { name: "One-Bedroom Villa", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 7200, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }),
      room("coconut-grove-villas", 2, { name: "Two-Bedroom Villa", bedType: "2 King Beds", maxGuests: 4, pricePerNight: 11800, image: IMG.roomFamily, mealPlan: "breakfast_included", cancellation: "non_refundable" }),
    ],
  }),
  makeHotel({
    id: "kovalam-beach-budget-inn",
    destinationId: "kovalam",
    name: "Kovalam Beach Budget Inn",
    propertyType: "Hotel",
    distanceLabel: "1.8 km from Lighthouse Beach",
    starRating: 2,
    guestRating: 7.4,
    reviewCount: 64,
    description: "A simple, affordable inn a short auto ride from Lighthouse Beach, popular with backpacker groups.",
    amenityPool: "simple",
    images: [IMG.beachfrontBudget],
    rooms: [
      room("kovalam-beach-budget-inn", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1800, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" }),
      room("kovalam-beach-budget-inn", 2, { name: "Family Room", bedType: "2 Double Beds", maxGuests: 4, pricePerNight: 2800, image: IMG.roomFamily, mealPlan: "room_only", cancellation: "non_refundable" }),
    ],
  }),

  // ---------------- Alappuzha ----------------
  makeHotel({
    id: "backwater-pearl-resort",
    destinationId: "alappuzha",
    name: "Backwater Pearl Resort",
    propertyType: "Resort",
    distanceLabel: "On the Punnamada backwaters",
    starRating: 4,
    guestRating: 8.8,
    reviewCount: 203,
    description: "Waterside cottages on stilts along the Punnamada backwaters, with a private jetty and houseboat transfers.",
    amenityPool: "full",
    images: [IMG.backwaterHouseboat, IMG.paddyPool],
    rooms: [
      room("backwater-pearl-resort", 1, { name: "Waterside Cottage", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 5600, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" }),
      room("backwater-pearl-resort", 2, { name: "Premium Lake View Cottage", bedType: "1 King Bed", maxGuests: 3, pricePerNight: 7400, image: IMG.roomKing, mealPlan: "half_board", cancellation: "free" }),
    ],
  }),
  makeHotel({
    id: "paddy-field-homestay",
    destinationId: "alappuzha",
    name: "Paddy Field Homestay",
    propertyType: "Homestay",
    distanceLabel: "6 km from Alappuzha town",
    starRating: 3,
    guestRating: 8.3,
    reviewCount: 74,
    description: "A family homestay set between working paddy fields, with home-cooked Kerala meals included.",
    amenityPool: "mid",
    images: [IMG.paddyPool, IMG.dining],
    rooms: [
      room("paddy-field-homestay", 1, { name: "Paddy View Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 2600, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" }),
      room("paddy-field-homestay", 2, { name: "Family Room", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 3900, image: IMG.roomFamily, mealPlan: "half_board", cancellation: "non_refundable" }),
    ],
  }),
  makeHotel({
    id: "emerald-houseboat-resort",
    destinationId: "alappuzha",
    name: "Emerald Houseboat Resort",
    propertyType: "Resort",
    distanceLabel: "On the Punnamada backwaters",
    starRating: 5,
    guestRating: 9.5,
    reviewCount: 57,
    description: "A luxury waterfront resort with stilted villas on the Punnamada backwaters and a private houseboat for guest cruises.",
    amenityPool: "full",
    images: [IMG.backwaterHouseboat, IMG.paddyPool, IMG.dining],
    rooms: [
      room("emerald-houseboat-resort", 1, { name: "Backwater View Villa", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 9800, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }),
      room("emerald-houseboat-resort", 2, { name: "Backwater Luxury Suite", bedType: "1 King Bed + Sofa Bed", maxGuests: 3, pricePerNight: 15200, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "free" }),
    ],
  }),

  // ---------------- Wayanad ----------------
  makeHotel({
    id: "wayanad-wild-canopy",
    destinationId: "wayanad",
    name: "Wayanad Wild Canopy",
    propertyType: "Resort",
    distanceLabel: "3 km from Chembra Peak trailhead",
    starRating: 4,
    guestRating: 8.9,
    reviewCount: 158,
    description: "Treehouse-style cottages overlooking the Wayanad forest canopy, with guided nature walks included.",
    amenityPool: "full",
    images: [IMG.forestVilla, IMG.goldenTerrace],
    rooms: [
      room("wayanad-wild-canopy", 1, { name: "Canopy Cottage", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 6800, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }),
      room("wayanad-wild-canopy", 2, { name: "Family Treehouse", bedType: "1 King Bed + Bunk", maxGuests: 4, pricePerNight: 9900, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "non_refundable" }),
    ],
  }),
  makeHotel({
    id: "wayanad-homestay-retreat",
    destinationId: "wayanad",
    name: "Wayanad Homestay Retreat",
    propertyType: "Homestay",
    distanceLabel: "5 km from Chembra Peak trailhead",
    starRating: 3,
    guestRating: 8.0,
    reviewCount: 41,
    description: "A budget-friendly coffee-estate homestay with simple rooms and home-cooked meals.",
    amenityPool: "simple",
    images: [IMG.forestVilla],
    rooms: [
      room("wayanad-homestay-retreat", 1, { name: "Plantation View Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 1900, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" }),
      room("wayanad-homestay-retreat", 2, { name: "Family Room", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 2900, image: IMG.roomFamily, mealPlan: "room_only", cancellation: "non_refundable" }),
    ],
  }),

  // ---------------- Kochi ----------------
  makeHotel({
    id: "fort-kochi-heritage-inn",
    destinationId: "kochi",
    name: "Fort Kochi Heritage Inn",
    propertyType: "Hotel",
    distanceLabel: "400 m from Chinese Fishing Nets",
    starRating: 4,
    guestRating: 8.5,
    reviewCount: 241,
    description: "A restored Dutch-era townhouse in Fort Kochi's heritage quarter, a short stroll from the waterfront.",
    amenityPool: "full",
    images: [IMG.heritageFacade, IMG.luxuryNight, IMG.dining],
    rooms: [
      room("fort-kochi-heritage-inn", 1, { name: "Heritage Double Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 4400, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" }),
      room("fort-kochi-heritage-inn", 2, { name: "Courtyard Suite", bedType: "1 King Bed", maxGuests: 3, pricePerNight: 6900, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "free" }),
    ],
  }),
  makeHotel({
    id: "kochi-city-budget-inn",
    destinationId: "kochi",
    name: "Kochi City Budget Inn",
    propertyType: "Hotel",
    distanceLabel: "2.6 km from Fort Kochi",
    starRating: 2,
    guestRating: 7.3,
    reviewCount: 58,
    description: "A simple city hotel close to the Ernakulam boat jetty, a practical base for an overnight stop.",
    amenityPool: "simple",
    images: [IMG.budgetRoom],
    rooms: [
      room("kochi-city-budget-inn", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1600, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" }),
      room("kochi-city-budget-inn", 2, { name: "Family Room", bedType: "2 Double Beds", maxGuests: 4, pricePerNight: 2600, image: IMG.roomFamily, mealPlan: "room_only", cancellation: "non_refundable" }),
    ],
  }),
  makeHotel({
    id: "kochi-marina-luxury-resort",
    destinationId: "kochi",
    name: "Kochi Marina Luxury Resort",
    propertyType: "Resort",
    distanceLabel: "Marine Drive waterfront",
    starRating: 5,
    guestRating: 9.2,
    reviewCount: 88,
    description: "A luxury waterfront resort on Marine Drive with harbor-view suites and a rooftop infinity pool.",
    amenityPool: "full",
    images: [IMG.marinaFront, IMG.poolDusk, IMG.dining],
    rooms: [
      room("kochi-marina-luxury-resort", 1, { name: "Marina View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 12000, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }),
      room("kochi-marina-luxury-resort", 2, { name: "Marina Luxury Suite", bedType: "1 King Bed + Sofa Bed", maxGuests: 3, pricePerNight: 18000, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "free" }),
    ],
  }),

  // ========== Inventory expansion (demo-inventory-expansion task) ==========
  // ---------------- Munnar (expansion) ----------------
  makeHotel({ id: "hb-munnar-04", destinationId: "munnar", name: "Rose Garden Resort", propertyType: "Resort", distanceLabel: "3.8 km from town centre", starRating: 4, guestRating: 8.6, reviewCount: 91, description: "A mid-range resort built around terraced rose gardens, close to Munnar's main viewpoints.", amenityPool: "full", images: [IMG.hillPool, IMG.goldenTerrace], rooms: [room("hb-munnar-04", 1, { name: "Garden View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 4500, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-munnar-04", 2, { name: "Family Room", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 6900, image: IMG.roomFamily, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-munnar-05", destinationId: "munnar", name: "Misty Meadows Homestay", propertyType: "Homestay", distanceLabel: "6.5 km from town centre", starRating: 3, guestRating: 7.9, reviewCount: 32, description: "A hilltop homestay wrapped in morning mist, with home-cooked Kerala breakfast on the veranda.", amenityPool: "mid", images: [IMG.resortExterior], rooms: [room("hb-munnar-05", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1600, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" })] }),
  makeHotel({ id: "hb-munnar-06", destinationId: "munnar", name: "Top Station Budget Rooms", propertyType: "Hotel", distanceLabel: "2.8 km from town centre", starRating: 2, guestRating: 6.9, reviewCount: 40, description: "A very basic, very affordable stay for groups prioritizing budget over amenities.", amenityPool: "simple", images: [IMG.budgetRoom], rooms: [room("hb-munnar-06", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1200, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),

  // ---------------- Thekkady (expansion) ----------------
  makeHotel({ id: "hb-thekkady-04", destinationId: "thekkady", name: "Periyar Lake View Resort", propertyType: "Resort", distanceLabel: "2.5 km from Periyar reserve", starRating: 4, guestRating: 8.7, reviewCount: 69, description: "A resort overlooking Periyar Lake, with cottages positioned for sunrise boat-safari views.", amenityPool: "full", images: [IMG.hillPool, IMG.resortExterior], rooms: [room("hb-thekkady-04", 1, { name: "Lake View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 4600, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-thekkady-04", 2, { name: "Family Suite", bedType: "1 King Bed + Sofa Bed", maxGuests: 4, pricePerNight: 7000, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-thekkady-05", destinationId: "thekkady", name: "Kumily Town Budget Inn", propertyType: "Hotel", distanceLabel: "0.5 km from Kumily town centre", starRating: 2, guestRating: 7.1, reviewCount: 55, description: "A budget hotel right in Kumily town, close to the spice shops and reserve gate.", amenityPool: "simple", images: [IMG.budgetRoom], rooms: [room("hb-thekkady-05", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1600, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),

  // ---------------- Kovalam (expansion) ----------------
  makeHotel({ id: "hb-kovalam-04", destinationId: "kovalam", name: "Samudra Beach Resort", propertyType: "Resort", distanceLabel: "1 km from Lighthouse Beach", starRating: 4, guestRating: 8.8, reviewCount: 87, description: "A resort on the quieter Samudra Beach, a short walk north of the main Lighthouse Beach crowds.", amenityPool: "full", images: [IMG.beachfront, IMG.poolDusk], rooms: [room("hb-kovalam-04", 1, { name: "Sea View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 5400, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-kovalam-04", 2, { name: "Family Suite", bedType: "1 King Bed + Sofa Bed", maxGuests: 4, pricePerNight: 8200, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-kovalam-05", destinationId: "kovalam", name: "Ashoka Beach Boutique Hotel", propertyType: "Villa", distanceLabel: "0.8 km from Lighthouse Beach", starRating: 4, guestRating: 9.0, reviewCount: 69, description: "A small design hotel with a rooftop lounge looking out over the lighthouse and the sea.", amenityPool: "full", images: [IMG.cabanaDusk, IMG.beachfront], rooms: [room("hb-kovalam-05", 1, { name: "Sea View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 5800, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" })] }),

  // ---------------- Alappuzha (expansion) ----------------
  makeHotel({ id: "hb-alappuzha-04", destinationId: "alappuzha", name: "Punnamada Lake Resort", propertyType: "Resort", distanceLabel: "On Punnamada Lake", starRating: 4, guestRating: 8.7, reviewCount: 83, description: "Lakeside cottages facing the Nehru Trophy boat race course, with a jetty for sunset cruises.", amenityPool: "full", images: [IMG.backwaterHouseboat, IMG.paddyPool], rooms: [room("hb-alappuzha-04", 1, { name: "Lake View Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 5400, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-alappuzha-04", 2, { name: "Family Cottage", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 8200, image: IMG.roomFamily, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-alappuzha-05", destinationId: "alappuzha", name: "Marari Beach Resort", propertyType: "Resort", distanceLabel: "Mararikulam beach, 14 km away", starRating: 5, guestRating: 9.3, reviewCount: 66, description: "A premium beachfront resort at Marari, with thatched-roof cottages right on the sand.", amenityPool: "full", images: [IMG.beachfront, IMG.poolDusk], rooms: [room("hb-alappuzha-05", 1, { name: "Sea View Cottage", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 10500, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-alappuzha-05", 2, { name: "Beachfront Suite", bedType: "1 King Bed + Sofa Bed", maxGuests: 3, pricePerNight: 16000, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "free" })] }),

  // ---------------- Wayanad (expansion) ----------------
  makeHotel({ id: "hb-wayanad-03", destinationId: "wayanad", name: "Chembra Peak Resort", propertyType: "Resort", distanceLabel: "4 km from Chembra Peak trailhead", starRating: 4, guestRating: 8.6, reviewCount: 61, description: "A trekker-friendly resort at the base of Chembra Peak, with an early-breakfast service for sunrise climbers.", amenityPool: "full", images: [IMG.hillPool, IMG.goldenTerrace], rooms: [room("hb-wayanad-03", 1, { name: "Hill View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 4400, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-wayanad-03", 2, { name: "Family Room", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 6800, image: IMG.roomFamily, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-wayanad-04", destinationId: "wayanad", name: "Edakkal Caves Boutique Resort", propertyType: "Villa", distanceLabel: "2 km from Edakkal Caves", starRating: 4, guestRating: 8.9, reviewCount: 44, description: "A design-forward boutique resort close to the Edakkal Caves petroglyph site, with rooftop valley views.", amenityPool: "full", images: [IMG.forestVilla, IMG.cabanaDusk], rooms: [room("hb-wayanad-04", 1, { name: "Valley View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 5000, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" })] }),

  // ---------------- Kochi (expansion) ----------------
  makeHotel({ id: "hb-kochi-04", destinationId: "kochi", name: "Bolgatty Palace Heritage Hotel", propertyType: "Hotel", distanceLabel: "Bolgatty Island, 4 km away", starRating: 5, guestRating: 9.1, reviewCount: 59, description: "A 17th-century Dutch palace turned heritage hotel on its own island, set in landscaped gardens.", amenityPool: "full", images: [IMG.heritageFacade, IMG.poolDusk], rooms: [room("hb-kochi-04", 1, { name: "Garden View Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 5400, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-kochi-04", 2, { name: "Backwater Suite", bedType: "1 King Bed + Sofa Bed", maxGuests: 3, pricePerNight: 8200, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-kochi-05", destinationId: "kochi", name: "Vypin Beach Resort", propertyType: "Resort", distanceLabel: "Vypin Island, 8.2 km away", starRating: 4, guestRating: 8.5, reviewCount: 73, description: "A quieter beachfront resort across the ferry on Vypin Island, with a pool facing the Arabian Sea.", amenityPool: "full", images: [IMG.beachfront, IMG.poolDusk], rooms: [room("hb-kochi-05", 1, { name: "Sea View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 5200, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" })] }),

  // ---------------- Kollam (new district) ----------------
  makeHotel({ id: "hb-kollam-01", destinationId: "disc-kollam", name: "Ashtamudi Lake Resort", propertyType: "Resort", distanceLabel: "On Ashtamudi Lake", starRating: 4, guestRating: 8.4, reviewCount: 48, description: "A lakeside resort on Ashtamudi Lake's calmer backwaters, a quieter alternative to Alleppey's houseboat crowds.", amenityPool: "full", images: [IMG.backwaterHouseboat, IMG.paddyPool], rooms: [room("hb-kollam-01", 1, { name: "Lake View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 4200, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-kollam-01", 2, { name: "Family Room", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 6400, image: IMG.roomFamily, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-kollam-02", destinationId: "disc-kollam", name: "Kollam Town Budget Hotel", propertyType: "Hotel", distanceLabel: "Town centre", starRating: 2, guestRating: 6.6, reviewCount: 26, description: "A basic, affordable town hotel convenient for the boat jetty and railway station.", amenityPool: "simple", images: [IMG.budgetRoom], rooms: [room("hb-kollam-02", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1100, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),

  // ---------------- Kumarakom (new, Kottayam district) ----------------
  makeHotel({ id: "hb-kumarakom-01", destinationId: "disc-kumarakom", name: "Kumarakom Backwater Resort", propertyType: "Resort", distanceLabel: "Vembanad Lake shore", starRating: 5, guestRating: 9.2, reviewCount: 64, description: "A premium backwater resort on Vembanad Lake with a private bird-sanctuary boat jetty.", amenityPool: "full", images: [IMG.backwaterHouseboat, IMG.poolDusk], rooms: [room("hb-kumarakom-01", 1, { name: "Lake View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 8800, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-kumarakom-01", 2, { name: "Lake Luxury Suite", bedType: "1 King Bed + Sofa Bed", maxGuests: 3, pricePerNight: 13800, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-kumarakom-02", destinationId: "disc-kumarakom", name: "Vembanad Bird Sanctuary Homestay", propertyType: "Homestay", distanceLabel: "2 km from Bird Sanctuary", starRating: 3, guestRating: 8.1, reviewCount: 29, description: "A family-run homestay close to the Kumarakom Bird Sanctuary, popular with early-morning birders.", amenityPool: "mid", images: [IMG.resortExterior], rooms: [room("hb-kumarakom-02", 1, { name: "Standard Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 1800, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" })] }),

  // ---------------- Palakkad (new district) ----------------
  makeHotel({ id: "hb-palakkad-01", destinationId: "disc-palakkad", name: "Malampuzha Garden Resort", propertyType: "Resort", distanceLabel: "Near Malampuzha Dam & Garden", starRating: 3, guestRating: 8.0, reviewCount: 36, description: "A garden-facing resort close to the Malampuzha Dam, with a pool overlooking the ornamental gardens.", amenityPool: "full", images: [IMG.hillPool, IMG.goldenTerrace], rooms: [room("hb-palakkad-01", 1, { name: "Garden View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 3600, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" })] }),
  makeHotel({ id: "hb-palakkad-02", destinationId: "disc-palakkad", name: "Palakkad Town Budget Hotel", propertyType: "Hotel", distanceLabel: "Town centre", starRating: 2, guestRating: 6.5, reviewCount: 30, description: "A practical town hotel for travelers crossing between Kerala and Tamil Nadu through the Palakkad gap.", amenityPool: "simple", images: [IMG.budgetRoom], rooms: [room("hb-palakkad-02", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1200, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),

  // ---------------- Nilambur (new, Malappuram district) ----------------
  makeHotel({ id: "hb-nilambur-01", destinationId: "disc-nilambur", name: "Adyanpara Falls Resort", propertyType: "Resort", distanceLabel: "Near Adyanpara Falls", starRating: 3, guestRating: 8.0, reviewCount: 19, description: "A small resort close to the Adyanpara waterfalls, with a pool fed from the same forest stream.", amenityPool: "full", images: [IMG.forestVilla], rooms: [room("hb-nilambur-01", 1, { name: "Forest View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 3200, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" })] }),

  // ---------------- Kozhikode (new district) ----------------
  makeHotel({ id: "hb-kozhikode-01", destinationId: "disc-kozhikode", name: "Kappad Beach Resort", propertyType: "Resort", distanceLabel: "Kappad Beach, 14 km away", starRating: 4, guestRating: 8.6, reviewCount: 52, description: "A beachfront resort at Kappad, where Vasco da Gama first landed in India, with a quiet historic shoreline.", amenityPool: "full", images: [IMG.beachfront, IMG.poolDusk], rooms: [room("hb-kozhikode-01", 1, { name: "Sea View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 4600, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-kozhikode-01", 2, { name: "Family Room", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 7000, image: IMG.roomFamily, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-kozhikode-02", destinationId: "disc-kozhikode", name: "Kozhikode Town Budget Inn", propertyType: "Hotel", distanceLabel: "Town centre", starRating: 2, guestRating: 7.0, reviewCount: 44, description: "A simple, affordable hotel in central Kozhikode, close to the railway station.", amenityPool: "simple", images: [IMG.budgetRoom], rooms: [room("hb-kozhikode-02", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1500, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),

  // ---------------- Kannur (new district) ----------------
  makeHotel({ id: "hb-kannur-01", destinationId: "disc-kannur", name: "Muzhappilangad Beach Resort", propertyType: "Resort", distanceLabel: "Muzhappilangad drive-in beach, 15 km away", starRating: 4, guestRating: 8.7, reviewCount: 43, description: "A resort by India's only drive-in beach, with beach-driving packages arranged for guests.", amenityPool: "full", images: [IMG.beachfront, IMG.poolDusk], rooms: [room("hb-kannur-01", 1, { name: "Sea View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 4400, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" })] }),

  // ---------------- Bekal (new, Kasaragod district) ----------------
  makeHotel({ id: "hb-bekal-01", destinationId: "disc-bekal", name: "Bekal Fort Beach Resort", propertyType: "Resort", distanceLabel: "Facing Bekal Fort", starRating: 5, guestRating: 9.3, reviewCount: 57, description: "A premium golf-and-beach resort with villas facing Kerala's largest fort rising out of the sea.", amenityPool: "full", images: [IMG.beachfront, IMG.poolDusk], rooms: [room("hb-bekal-01", 1, { name: "Fort View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 9200, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-bekal-01", 2, { name: "Fort View Luxury Suite", bedType: "1 King Bed + Sofa Bed", maxGuests: 3, pricePerNight: 14500, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-bekal-02", destinationId: "disc-bekal", name: "Bekal Town Budget Inn", propertyType: "Hotel", distanceLabel: "Town centre", starRating: 2, guestRating: 6.4, reviewCount: 14, description: "A basic budget inn for travelers visiting the fort without resort-level spending.", amenityPool: "simple", images: [IMG.budgetRoom], rooms: [room("hb-bekal-02", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1100, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),

  // ---------------- Sabarimala (pilgrimage, demo) ----------------
  makeHotel({ id: "hb-sabarimala-01", destinationId: "sabarimala", name: "Sannidhanam Pilgrim Lodge (Demo)", propertyType: "Homestay", distanceLabel: "Near Sannidhanam", starRating: 2, guestRating: 6.8, reviewCount: 84, description: "Demo catalog entry — basic shared pilgrim lodging close to the Sannidhanam.", amenityPool: "simple", images: [IMG.resortExterior], rooms: [room("hb-sabarimala-01", 1, { name: "Shared Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1200, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),

  // ---------------- Guruvayur (pilgrimage, demo) ----------------
  makeHotel({ id: "hb-guruvayur-01", destinationId: "guruvayur", name: "Guruvayur Heritage Stay (Demo)", propertyType: "Hotel", distanceLabel: "0.6 km from temple", starRating: 3, guestRating: 7.8, reviewCount: 142, description: "Demo catalog entry — a traditional Kerala-style heritage stay a short walk from the temple.", amenityPool: "mid", images: [IMG.heritageFacade], rooms: [room("hb-guruvayur-01", 1, { name: "Heritage Double Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 2800, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" })] }),

  // ---------------- Erumeli (pilgrimage, demo) ----------------
  makeHotel({ id: "hb-erumeli-01", destinationId: "erumeli", name: "Erumeli Trailhead Lodge (Demo)", propertyType: "Homestay", distanceLabel: "Near Vavar Palli", starRating: 2, guestRating: 6.9, reviewCount: 53, description: "Demo catalog entry — simple lodging for groups starting the traditional route from Erumeli.", amenityPool: "simple", images: [IMG.resortExterior], rooms: [room("hb-erumeli-01", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1300, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),

  // ---------------- Chottanikkara (pilgrimage, demo) ----------------
  makeHotel({ id: "hb-chottanikkara-01", destinationId: "chottanikkara", name: "Chottanikkara Devi Guesthouse (Demo)", propertyType: "Homestay", distanceLabel: "0.5 km from temple", starRating: 3, guestRating: 7.6, reviewCount: 68, description: "Demo catalog entry — a modest guesthouse close to the Chottanikkara temple.", amenityPool: "mid", images: [IMG.resortExterior], rooms: [room("hb-chottanikkara-01", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1400, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" })] }),

  // ---------------- Ambalapuzha (pilgrimage, demo) ----------------
  makeHotel({ id: "hb-ambalapuzha-01", destinationId: "ambalapuzha", name: "Ambalapuzha Heritage Inn (Demo)", propertyType: "Hotel", distanceLabel: "0.4 km from temple", starRating: 3, guestRating: 7.9, reviewCount: 91, description: "Demo catalog entry — a heritage-style inn near the Ambalapuzha Sri Krishna Temple.", amenityPool: "mid", images: [IMG.heritageFacade], rooms: [room("hb-ambalapuzha-01", 1, { name: "Heritage Double Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 2600, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" })] }),

  // ========== Demo inventory top-up: every destination gets 3+ options ==========
  // ---------------- Wayanad (top-up) ----------------
  makeHotel({ id: "hb-wayanad-05", destinationId: "wayanad", name: "Kalpetta Coffee Estate Homestay", propertyType: "Homestay", distanceLabel: "5 km from Kalpetta town", starRating: 3, guestRating: 8.3, reviewCount: 38, description: "A planter's bungalow on a working coffee estate, with plantation walks and home-cooked Wayanad meals.", amenityPool: "mid", images: [IMG.forestVilla, IMG.resortExterior], rooms: [room("hb-wayanad-05", 1, { name: "Estate View Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 2200, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-wayanad-05", 2, { name: "Family Room", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 3600, image: IMG.roomFamily, mealPlan: "half_board", cancellation: "free" })] }),

  // ---------------- Kollam (top-up) ----------------
  makeHotel({ id: "hb-kollam-03", destinationId: "disc-kollam", name: "Munroe Island Canal Homestay", propertyType: "Homestay", distanceLabel: "Munroe Island, 25 km away", starRating: 3, guestRating: 8.5, reviewCount: 41, description: "A canal-side homestay on Munroe Island, with country-boat rides through the narrow village waterways.", amenityPool: "mid", images: [IMG.backwaterHouseboat, IMG.resortExterior], rooms: [room("hb-kollam-03", 1, { name: "Canal View Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 2400, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-kollam-03", 2, { name: "Family Room", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 3800, image: IMG.roomFamily, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-kollam-04", destinationId: "disc-kollam", name: "Thangassery Lighthouse Hotel", propertyType: "Hotel", distanceLabel: "1.5 km from Kollam Beach", starRating: 3, guestRating: 7.7, reviewCount: 57, description: "A comfortable mid-range hotel near the Thangassery lighthouse and Kollam Beach, good for group stopovers.", amenityPool: "mid", images: [IMG.resortExterior, IMG.dining], rooms: [room("hb-kollam-04", 1, { name: "Deluxe Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 2700, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-kollam-04", 2, { name: "Triple Room", bedType: "1 King Bed + 1 Single", maxGuests: 3, pricePerNight: 3400, image: IMG.roomFamily, mealPlan: "breakfast_included", cancellation: "non_refundable" })] }),

  // ---------------- Kumarakom (top-up) ----------------
  makeHotel({ id: "hb-kumarakom-03", destinationId: "disc-kumarakom", name: "Kavanattinkara Lake Villas", propertyType: "Villa", distanceLabel: "3 km from Kumarakom jetty", starRating: 4, guestRating: 8.8, reviewCount: 46, description: "Private pool villas on a quiet arm of Vembanad Lake, with a sunset deck at every villa.", amenityPool: "full", images: [IMG.paddyPool, IMG.cabanaDusk], rooms: [room("hb-kumarakom-03", 1, { name: "Pool Villa", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 7600, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-kumarakom-03", 2, { name: "Two-Bedroom Villa", bedType: "2 King Beds", maxGuests: 4, pricePerNight: 12400, image: IMG.roomSuite, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-kumarakom-04", destinationId: "disc-kumarakom", name: "Kumarakom Junction Inn", propertyType: "Hotel", distanceLabel: "Kumarakom town", starRating: 2, guestRating: 7.0, reviewCount: 23, description: "A clean, no-frills inn on the main road, useful for budget groups visiting the lake for the day.", amenityPool: "simple", images: [IMG.budgetRoom], rooms: [room("hb-kumarakom-04", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1300, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),

  // ---------------- Palakkad (top-up) ----------------
  makeHotel({ id: "hb-palakkad-03", destinationId: "disc-palakkad", name: "Nelliampathy Orange Estate Resort", propertyType: "Resort", distanceLabel: "Nelliampathy hills, 60 km away", starRating: 4, guestRating: 8.7, reviewCount: 34, description: "A hill-station resort among orange and tea estates on the Nelliampathy plateau, with misty viewpoint treks.", amenityPool: "full", images: [IMG.hillPool, IMG.goldenTerrace], rooms: [room("hb-palakkad-03", 1, { name: "Valley View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 4800, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-palakkad-03", 2, { name: "Family Cottage", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 7200, image: IMG.roomFamily, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-palakkad-04", destinationId: "disc-palakkad", name: "Kalpathy Agraharam Heritage Home", propertyType: "Homestay", distanceLabel: "Kalpathy heritage street, 2 km away", starRating: 3, guestRating: 8.4, reviewCount: 27, description: "A restored agraharam house on the Kalpathy heritage street, with traditional vegetarian meals.", amenityPool: "mid", images: [IMG.heritageFacade], rooms: [room("hb-palakkad-04", 1, { name: "Heritage Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 2500, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" })] }),

  // ---------------- Nilambur (top-up) ----------------
  makeHotel({ id: "hb-nilambur-02", destinationId: "disc-nilambur", name: "Teak Museum Forest Lodge", propertyType: "Resort", distanceLabel: "1 km from Teak Museum", starRating: 3, guestRating: 8.1, reviewCount: 22, description: "A wood-built forest lodge near the Nilambur teak plantations and the Conolly's Plot walk.", amenityPool: "mid", images: [IMG.forestVilla], rooms: [room("hb-nilambur-02", 1, { name: "Forest Cottage", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 2900, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-nilambur-02", 2, { name: "Family Cottage", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 4400, image: IMG.roomFamily, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-nilambur-03", destinationId: "disc-nilambur", name: "Chaliyar Riverside Homestay", propertyType: "Homestay", distanceLabel: "On the Chaliyar river", starRating: 3, guestRating: 7.9, reviewCount: 18, description: "A riverside homestay with bamboo-raft rides on the Chaliyar and Malabar home cooking.", amenityPool: "mid", images: [IMG.resortExterior], rooms: [room("hb-nilambur-03", 1, { name: "River View Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 1900, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" })] }),
  makeHotel({ id: "hb-nilambur-04", destinationId: "disc-nilambur", name: "Nilambur Town Lodge", propertyType: "Hotel", distanceLabel: "Town centre", starRating: 2, guestRating: 6.7, reviewCount: 15, description: "A simple town lodge near the railway station, the end of the scenic Shoranur–Nilambur line.", amenityPool: "simple", images: [IMG.budgetRoom], rooms: [room("hb-nilambur-04", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1000, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),

  // ---------------- Kozhikode (top-up) ----------------
  makeHotel({ id: "hb-kozhikode-03", destinationId: "disc-kozhikode", name: "Mittai Theruvu City Hotel", propertyType: "Hotel", distanceLabel: "Near SM Street, 0.8 km", starRating: 3, guestRating: 8.2, reviewCount: 96, description: "A modern city hotel a short walk from SM Street and Kozhikode Beach, known for its Malabar breakfast.", amenityPool: "mid", images: [IMG.resortExterior, IMG.dining], rooms: [room("hb-kozhikode-03", 1, { name: "Deluxe Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 3000, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-kozhikode-03", 2, { name: "Family Room", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 4600, image: IMG.roomFamily, mealPlan: "breakfast_included", cancellation: "free" })] }),
  makeHotel({ id: "hb-kozhikode-04", destinationId: "disc-kozhikode", name: "Kadalundi Bird Sanctuary Homestay", propertyType: "Homestay", distanceLabel: "Kadalundi, 20 km away", starRating: 3, guestRating: 8.0, reviewCount: 21, description: "A quiet estuary homestay beside the Kadalundi bird sanctuary, with early-morning canoe outings.", amenityPool: "mid", images: [IMG.backwaterHouseboat], rooms: [room("hb-kozhikode-04", 1, { name: "Estuary View Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 2100, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" })] }),

  // ---------------- Kannur (top-up) ----------------
  makeHotel({ id: "hb-kannur-02", destinationId: "disc-kannur", name: "Payyambalam Beach Hotel", propertyType: "Hotel", distanceLabel: "Payyambalam Beach, 2 km away", starRating: 3, guestRating: 7.9, reviewCount: 48, description: "A beach-facing hotel near Payyambalam, convenient for St. Angelo Fort and evening Theyyam outings.", amenityPool: "mid", images: [IMG.beachfrontBudget, IMG.dining], rooms: [room("hb-kannur-02", 1, { name: "Sea View Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 2900, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-kannur-02", 2, { name: "Triple Room", bedType: "1 King Bed + 1 Single", maxGuests: 3, pricePerNight: 3600, image: IMG.roomFamily, mealPlan: "breakfast_included", cancellation: "non_refundable" })] }),
  makeHotel({ id: "hb-kannur-03", destinationId: "disc-kannur", name: "Theyyam Village Heritage Home", propertyType: "Homestay", distanceLabel: "15 km from Kannur town", starRating: 3, guestRating: 8.6, reviewCount: 33, description: "A traditional tharavad home whose hosts arrange visits to Theyyam performances in season.", amenityPool: "mid", images: [IMG.heritageFacade], rooms: [room("hb-kannur-03", 1, { name: "Heritage Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 2300, image: IMG.roomTwin, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-kannur-04", destinationId: "disc-kannur", name: "Kannur Station Budget Lodge", propertyType: "Hotel", distanceLabel: "Near railway station", starRating: 2, guestRating: 6.6, reviewCount: 29, description: "A basic budget lodge near Kannur railway station for short stopovers.", amenityPool: "simple", images: [IMG.budgetRoom], rooms: [room("hb-kannur-04", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1000, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),

  // ---------------- Bekal (top-up) ----------------
  makeHotel({ id: "hb-bekal-03", destinationId: "disc-bekal", name: "Valiyaparamba Backwater Homestay", propertyType: "Homestay", distanceLabel: "Valiyaparamba, 30 km away", starRating: 3, guestRating: 8.4, reviewCount: 24, description: "A homestay on Kerala's northernmost backwaters, with houseboat day-cruises through Valiyaparamba's islands.", amenityPool: "mid", images: [IMG.backwaterHouseboat], rooms: [room("hb-bekal-03", 1, { name: "Backwater View Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 2400, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-bekal-03", 2, { name: "Family Room", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 3800, image: IMG.roomFamily, mealPlan: "half_board", cancellation: "free" })] }),
  makeHotel({ id: "hb-bekal-04", destinationId: "disc-bekal", name: "Kappil Beach Cottages", propertyType: "Resort", distanceLabel: "Kappil Beach, 6 km from fort", starRating: 3, guestRating: 8.0, reviewCount: 31, description: "Laterite-stone cottages near Kappil Beach, with a sunset trail up Kodi Cliff.", amenityPool: "mid", images: [IMG.beachfrontBudget], rooms: [room("hb-bekal-04", 1, { name: "Garden Cottage", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 3200, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" })] }),

  // ---------------- Sabarimala (top-up, demo) ----------------
  makeHotel({ id: "hb-sabarimala-02", destinationId: "sabarimala", name: "Pamba Base Camp Rest House (Demo)", propertyType: "Hotel", distanceLabel: "Pamba, base of the trek", starRating: 2, guestRating: 7.0, reviewCount: 112, description: "Demo catalog entry — group rest-house rooms at Pamba for pilgrims before and after the climb.", amenityPool: "simple", images: [IMG.budgetRoom], rooms: [room("hb-sabarimala-02", 1, { name: "Dormitory Room (6 beds)", bedType: "6 Single Beds", maxGuests: 6, pricePerNight: 2400, image: IMG.roomFamily, mealPlan: "room_only", cancellation: "non_refundable" }), room("hb-sabarimala-02", 2, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1100, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),
  makeHotel({ id: "hb-sabarimala-03", destinationId: "sabarimala", name: "Nilakkal Pilgrim Inn (Demo)", propertyType: "Hotel", distanceLabel: "Nilakkal parking hub", starRating: 2, guestRating: 6.9, reviewCount: 67, description: "Demo catalog entry — basic rooms at the Nilakkal base, where pilgrim vehicles park and shuttle buses start.", amenityPool: "simple", images: [IMG.budgetRoom], rooms: [room("hb-sabarimala-03", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1000, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),

  // ---------------- Guruvayur (top-up, demo) ----------------
  makeHotel({ id: "hb-guruvayur-02", destinationId: "guruvayur", name: "East Nada Residency (Demo)", propertyType: "Hotel", distanceLabel: "0.3 km from East Nada", starRating: 3, guestRating: 8.0, reviewCount: 188, description: "Demo catalog entry — a vegetarian-only hotel steps from the East Nada, with early-darshan wake-up calls.", amenityPool: "mid", images: [IMG.resortExterior, IMG.dining], rooms: [room("hb-guruvayur-02", 1, { name: "Deluxe Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 2600, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-guruvayur-02", 2, { name: "Family Room", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 3900, image: IMG.roomFamily, mealPlan: "breakfast_included", cancellation: "free" })] }),
  makeHotel({ id: "hb-guruvayur-03", destinationId: "guruvayur", name: "Punnathur Kotta Guest House (Demo)", propertyType: "Homestay", distanceLabel: "3 km from temple", starRating: 2, guestRating: 7.4, reviewCount: 61, description: "Demo catalog entry — a simple guest house near the temple elephant sanctuary.", amenityPool: "simple", images: [IMG.budgetRoom], rooms: [room("hb-guruvayur-03", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1200, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),

  // ---------------- Erumeli (top-up, demo) ----------------
  makeHotel({ id: "hb-erumeli-02", destinationId: "erumeli", name: "Erumeli Town Residency (Demo)", propertyType: "Hotel", distanceLabel: "Town centre", starRating: 3, guestRating: 7.3, reviewCount: 39, description: "Demo catalog entry — a mid-range town hotel with group rooms for pilgrim parties.", amenityPool: "mid", images: [IMG.resortExterior], rooms: [room("hb-erumeli-02", 1, { name: "Deluxe Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 2000, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-erumeli-02", 2, { name: "Group Room (4 beds)", bedType: "4 Single Beds", maxGuests: 4, pricePerNight: 2800, image: IMG.roomFamily, mealPlan: "room_only", cancellation: "non_refundable" })] }),
  makeHotel({ id: "hb-erumeli-03", destinationId: "erumeli", name: "Rubber Estate Homestay (Demo)", propertyType: "Homestay", distanceLabel: "6 km from Erumeli", starRating: 3, guestRating: 8.1, reviewCount: 17, description: "Demo catalog entry — a quiet homestay on a rubber estate outside town.", amenityPool: "mid", images: [IMG.forestVilla], rooms: [room("hb-erumeli-03", 1, { name: "Estate Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 1800, image: IMG.roomTwin, mealPlan: "half_board", cancellation: "free" })] }),

  // ---------------- Chottanikkara (top-up, demo) ----------------
  makeHotel({ id: "hb-chottanikkara-02", destinationId: "chottanikkara", name: "Temple Road Residency (Demo)", propertyType: "Hotel", distanceLabel: "1 km from temple", starRating: 3, guestRating: 7.8, reviewCount: 54, description: "Demo catalog entry — a modern hotel on the temple road, 30 minutes from Kochi city.", amenityPool: "mid", images: [IMG.resortExterior], rooms: [room("hb-chottanikkara-02", 1, { name: "Deluxe Room", bedType: "1 King Bed", maxGuests: 2, pricePerNight: 2400, image: IMG.roomKing, mealPlan: "breakfast_included", cancellation: "free" }), room("hb-chottanikkara-02", 2, { name: "Family Room", bedType: "2 Queen Beds", maxGuests: 4, pricePerNight: 3600, image: IMG.roomFamily, mealPlan: "breakfast_included", cancellation: "free" })] }),
  makeHotel({ id: "hb-chottanikkara-03", destinationId: "chottanikkara", name: "Hill Palace Road Lodge (Demo)", propertyType: "Hotel", distanceLabel: "Tripunithura, 6 km away", starRating: 2, guestRating: 7.1, reviewCount: 33, description: "Demo catalog entry — a budget lodge near the Hill Palace museum in Tripunithura.", amenityPool: "simple", images: [IMG.budgetRoom], rooms: [room("hb-chottanikkara-03", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1100, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),

  // ---------------- Ambalapuzha (top-up, demo) ----------------
  makeHotel({ id: "hb-ambalapuzha-02", destinationId: "ambalapuzha", name: "Paddy Fields Homestay (Demo)", propertyType: "Homestay", distanceLabel: "3 km from temple", starRating: 3, guestRating: 8.2, reviewCount: 26, description: "Demo catalog entry — a homestay among the Kuttanad paddy fields, with temple-payasam tasting arranged by the hosts.", amenityPool: "mid", images: [IMG.paddyPool], rooms: [room("hb-ambalapuzha-02", 1, { name: "Paddy View Room", bedType: "1 Queen Bed", maxGuests: 2, pricePerNight: 2000, image: IMG.roomTwin, mealPlan: "breakfast_included", cancellation: "free" })] }),
  makeHotel({ id: "hb-ambalapuzha-03", destinationId: "ambalapuzha", name: "Ambalapuzha Budget Lodge (Demo)", propertyType: "Hotel", distanceLabel: "Town centre", starRating: 2, guestRating: 6.8, reviewCount: 19, description: "Demo catalog entry — basic rooms on the highway, 15 minutes from Alappuzha town.", amenityPool: "simple", images: [IMG.budgetRoom], rooms: [room("hb-ambalapuzha-03", 1, { name: "Standard Room", bedType: "2 Twin Beds", maxGuests: 2, pricePerNight: 1000, image: IMG.roomTwin, mealPlan: "room_only", cancellation: "non_refundable" })] }),
  ...moreHotels(),
];

export function getHotelById(hotelId: string): Hotel | null {
  return MOCK_HOTELS.find((h) => h.id === hotelId) ?? null;
}

export function getRoomById(hotelId: string, roomId: string): HotelRoomOption | null {
  const hotel = getHotelById(hotelId);
  if (!hotel) return null;
  return hotel.rooms.find((r) => r.id === roomId) ?? null;
}
