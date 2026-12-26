/**
 * Mock accommodation catalog for the destination-based Hotel flow.
 * Structured so the shape (hotel → room types, numeric price/capacity) maps
 * directly onto a future real inventory API — swap the arrays below for a
 * fetch and the flow's room/pricing math keeps working unchanged.
 *
 * Hotels are tagged by `destinationId`, matching the ids in
 * `lib/kerala-locations.ts` — the same destinations the organizer actually
 * built their route from in the Destinations step.
 */

import { MORE_PLACES, familyRoomPrice, type PlaceImage, type StayKind } from "./more-places";
import { findBackendListing } from "./backend-listing-cache";

export type PropertyType = "Resort" | "Heritage Stay" | "Homestay" | "Boutique Hotel" | "Hotel";

export interface RoomType {
  id: string;
  name: string;
  sleeps: number;
  beds: string;
  view?: string;
  sizeSqft?: number;
  breakfastIncluded: boolean;
  cancellation: "free" | "non-refundable";
  amenities: string[];
  pricePerNight: number;
  imageUrl: string;
}

export interface HotelReview {
  author: string;
  date: string;
  text: string;
}

export interface Hotel {
  id: string;
  destinationId: string;
  name: string;
  propertyType: PropertyType;
  locationLabel: string;
  distanceFromCenterKm: number;
  rating: number;
  ratingLabel: string;
  reviewCount: number;
  ratingBreakdown: { cleanliness: number; location: number; service: number };
  description: string;
  amenities: string[];
  heroImage: string;
  galleryImages: string[];
  reviews: HotelReview[];
  freeCancellationAvailable: boolean;
  rooms: RoomType[];
}

const IMG = {
  hillCottagesPool:
    "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80",
  genericHotel:
    "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
  paddyFieldPool:
    "https://images.unsplash.com/photo-1615460549969-36fa19521a4f?auto=format&fit=crop&w=1200&q=80",
  luxuryNight:
    "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80",
  poolCabanaDusk:
    "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?auto=format&fit=crop&w=1200&q=80",
  poolDusk2:
    "https://images.unsplash.com/photo-1596436889106-be35e843f974?auto=format&fit=crop&w=1200&q=80",
  viewGoldenTerrace:
    "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=1200&q=80",
  dining:
    "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?auto=format&fit=crop&w=1200&q=80",
  roomCozyKing:
    "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=900&q=80",
  roomFamilyWood:
    "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80",
  roomHeritage:
    "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80",
  budgetRoom:
    "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=900&q=80",
  hillsideAlt:
    "https://images.unsplash.com/photo-1585640036119-ce2bf9c502d8?auto=format&fit=crop&w=1200&q=80",
  backwaterAlt:
    "https://images.unsplash.com/photo-1704365159747-1f7b8913044f?auto=format&fit=crop&w=1200&q=80",
  marinaFront:
    "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80",
  // Reused from lib/hotel-booking-data.ts's IMG map (same approved Unsplash
  // ids, already proven elsewhere in this codebase) to give the expanded
  // catalog below more visual variety without inventing new photo ids.
  resortExterior:
    "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
  heritageFacade:
    "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80",
  backwaterHouseboat:
    "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1200&q=80",
  beachfront:
    "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
  forestVilla:
    "https://images.unsplash.com/photo-1587061949409-02df41d5e562?auto=format&fit=crop&w=1200&q=80",
  roomTwinAlt:
    "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=900&q=80",
  roomSuiteAlt:
    "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=900&q=80",
  beachfrontBudget:
    "https://images.unsplash.com/photo-1711192702535-eac61a78ecb0?auto=format&fit=crop&w=1200&q=80",
};

/** Demo-only — illustrative indicative pricing/room data, not a live rate
 *  feed. Mirrors the budget/standard/premium/luxury spread requested for
 *  the frontend demo; see the matching entries (shared id where the same
 *  property is also offered in lib/hotel-booking-data.ts's standalone
 *  flow) for cross-catalog consistency. */

function deluxeDouble(price: number, view: string): RoomType {
  return {
    id: "deluxe-double",
    name: "Deluxe Double Room",
    sleeps: 2,
    beds: "1 King Bed",
    view,
    breakfastIncluded: true,
    cancellation: "free",
    amenities: ["AC", "Wi-Fi", "Balcony"],
    pricePerNight: price,
    imageUrl: IMG.roomCozyKing,
  };
}

function familySuite(price: number, view: string): RoomType {
  return {
    id: "family-suite",
    name: "Family Suite",
    sleeps: 4,
    beds: "2 Beds",
    view,
    breakfastIncluded: true,
    cancellation: "free",
    amenities: ["AC", "Wi-Fi", "Sofa Area"],
    pricePerNight: price,
    imageUrl: IMG.roomFamilyWood,
  };
}

function standardTwin(price: number): RoomType {
  return {
    id: "standard-twin",
    name: "Standard Twin Room",
    sleeps: 2,
    beds: "2 Twin Beds",
    breakfastIncluded: false,
    cancellation: "non-refundable",
    amenities: ["Fan Cooled"],
    pricePerNight: price,
    imageUrl: IMG.roomHeritage,
  };
}

function luxurySuite(price: number, view: string): RoomType {
  return {
    id: "luxury-suite",
    name: "Luxury Suite",
    sleeps: 3,
    beds: "1 King Bed + Sofa Bed",
    view,
    breakfastIncluded: true,
    cancellation: "free",
    amenities: ["AC", "Wi-Fi", "Living Area", "Premium Toiletries", "Butler Service"],
    pricePerNight: price,
    imageUrl: IMG.luxuryNight,
  };
}

function heritageTwin(price: number, view: string): RoomType {
  return {
    id: "heritage-twin",
    name: "Heritage Twin Room",
    sleeps: 2,
    beds: "2 Twin Beds",
    view,
    breakfastIncluded: true,
    cancellation: "free",
    amenities: ["Wi-Fi", "Fan Cooled"],
    pricePerNight: price,
    imageUrl: IMG.roomHeritage,
  };
}

function premiumCottage(price: number, view: string): RoomType {
  return {
    id: "premium-cottage",
    name: "Premium Cottage",
    sleeps: 3,
    beds: "1 King Bed + Sofa",
    view,
    breakfastIncluded: true,
    cancellation: "free",
    amenities: ["AC", "Wi-Fi", "Balcony", "Mini Bar"],
    pricePerNight: price,
    imageUrl: IMG.roomFamilyWood,
  };
}

export const HOTELS: Hotel[] = [
  // ---------- Munnar ----------
  {
    id: "mountain-mist-resort",
    destinationId: "munnar",
    name: "Mountain Mist Resort",
    propertyType: "Resort",
    locationLabel: "Munnar · 2.4 km from center",
    distanceFromCenterKm: 2.4,
    rating: 4.8,
    ratingLabel: "Excellent",
    reviewCount: 128,
    ratingBreakdown: { cleanliness: 4.8, location: 4.7, service: 4.9 },
    description:
      "A hillside resort framed by tea estates, with an infinity-edge pool looking out over the Western Ghats.",
    amenities: ["Pool", "Wi-Fi", "Parking", "Restaurant", "AC", "Power Backup", "Room Service", "Laundry"],
    heroImage: IMG.hillCottagesPool,
    galleryImages: [IMG.poolCabanaDusk, IMG.viewGoldenTerrace, IMG.dining],
    reviews: [
      { author: "Rahul S.", date: "Oct 2023", text: "Amazing stay! The mountain views were unbeatable and the pool area is stunning at sunset." },
      { author: "Priya M.", date: "Sep 2023", text: "Perfect breakfast spread and the staff went out of their way for our group of 40." },
    ],
    freeCancellationAvailable: true,
    rooms: [
      deluxeDouble(4200, "Mountain view"),
      familySuite(6800, "Valley view"),
      standardTwin(2800),
    ],
  },
  {
    id: "tea-valley-inn",
    destinationId: "munnar",
    name: "Tea Valley Inn",
    propertyType: "Homestay",
    locationLabel: "Munnar · 5.1 km from center",
    distanceFromCenterKm: 5.1,
    rating: 4.2,
    ratingLabel: "Very Good",
    reviewCount: 64,
    ratingBreakdown: { cleanliness: 4.3, location: 4.0, service: 4.5 },
    description:
      "A family-run homestay in the middle of Munnar's tea gardens, known for home-cooked breakfasts and quiet mornings.",
    amenities: ["Wi-Fi", "Parking", "Restaurant"],
    heroImage: IMG.genericHotel,
    galleryImages: [IMG.viewGoldenTerrace],
    reviews: [
      { author: "Anand K.", date: "Aug 2023", text: "Simple, clean rooms and genuinely warm hosts. Great for a budget group trip." },
    ],
    freeCancellationAvailable: false,
    rooms: [
      standardTwin(1800),
      familySuite(2900, "Garden view"),
    ],
  },
  {
    id: "munnar-valley-lodge",
    destinationId: "munnar",
    name: "Munnar Valley Lodge",
    propertyType: "Hotel",
    locationLabel: "Munnar · 3.2 km from center",
    distanceFromCenterKm: 3.2,
    rating: 3.8,
    ratingLabel: "Good",
    reviewCount: 46,
    ratingBreakdown: { cleanliness: 3.9, location: 3.6, service: 3.9 },
    description:
      "A straightforward budget hotel on the Munnar-Kochi road, geared toward travelers who want a clean, no-frills base for sightseeing.",
    amenities: ["Wi-Fi", "Parking", "Hot Water"],
    heroImage: IMG.budgetRoom,
    galleryImages: [],
    reviews: [
      { author: "Suresh K.", date: "Mar 2024", text: "Basic but clean, and good value for a short stopover." },
    ],
    freeCancellationAvailable: false,
    rooms: [standardTwin(1500), familySuite(2400, "Road view")],
  },
  {
    id: "cloud-nine-luxury-resort",
    destinationId: "munnar",
    name: "Cloud Nine Luxury Resort",
    propertyType: "Resort",
    locationLabel: "Munnar · 4.8 km from center",
    distanceFromCenterKm: 4.8,
    rating: 4.9,
    ratingLabel: "Exceptional",
    reviewCount: 61,
    ratingBreakdown: { cleanliness: 4.9, location: 4.8, service: 5.0 },
    description:
      "A luxury hillside resort above the cloud line, with private-pool villas and a spa overlooking the tea valley — demo listing for the premium end of the Munnar range.",
    amenities: ["Pool", "Spa", "Wi-Fi", "Parking", "Restaurant", "AC", "Power Backup", "Room Service", "Butler Service"],
    heroImage: IMG.hillsideAlt,
    galleryImages: [IMG.viewGoldenTerrace, IMG.poolCabanaDusk],
    reviews: [
      { author: "Devika R.", date: "Jan 2024", text: "Worth every rupee — the private pool villa and the valley views were unmatched." },
    ],
    freeCancellationAvailable: true,
    rooms: [
      deluxeDouble(9500, "Valley view"),
      luxurySuite(14500, "Cloud-line view"),
    ],
  },

  // ---------- Alleppey ----------
  {
    id: "backwater-vista-hotel",
    destinationId: "alleppey",
    name: "Backwater Vista Hotel",
    propertyType: "Hotel",
    locationLabel: "Alleppey · 1.2 km from center",
    distanceFromCenterKm: 1.2,
    rating: 4.5,
    ratingLabel: "Excellent",
    reviewCount: 92,
    ratingBreakdown: { cleanliness: 4.6, location: 4.8, service: 4.3 },
    description:
      "A modern waterfront hotel overlooking Alleppey's palm-fringed backwaters, a short walk from the houseboat jetty.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC", "Power Backup", "Room Service"],
    heroImage: IMG.paddyFieldPool,
    galleryImages: [IMG.dining, IMG.poolDusk2],
    reviews: [
      { author: "Meera T.", date: "Nov 2023", text: "Loved waking up to the backwater view. Rooms are modern and spotless." },
    ],
    freeCancellationAvailable: true,
    rooms: [
      deluxeDouble(3600, "Backwater view"),
      familySuite(5800, "Backwater view"),
    ],
  },
  {
    id: "lakeside-heritage-stay",
    destinationId: "alleppey",
    name: "Lakeside Heritage Stay",
    propertyType: "Heritage Stay",
    locationLabel: "Alleppey · 3.6 km from center",
    distanceFromCenterKm: 3.6,
    rating: 4.6,
    ratingLabel: "Excellent",
    reviewCount: 51,
    ratingBreakdown: { cleanliness: 4.7, location: 4.4, service: 4.7 },
    description:
      "A restored heritage bungalow on the canal, furnished with antique Kerala woodwork and a private jetty.",
    amenities: ["Wi-Fi", "Restaurant", "Laundry", "Parking"],
    heroImage: IMG.luxuryNight,
    galleryImages: [IMG.roomHeritage],
    reviews: [
      { author: "Divya R.", date: "Jul 2023", text: "Full of character — the canal-side rooms are gorgeous at dusk." },
    ],
    freeCancellationAvailable: true,
    rooms: [
      { ...deluxeDouble(4400, "Canal view"), id: "heritage-double", name: "Heritage Double Room", imageUrl: IMG.roomHeritage },
      familySuite(7200, "Canal view"),
    ],
  },
  {
    id: "backwater-budget-stay",
    destinationId: "alleppey",
    name: "Backwater Budget Stay",
    propertyType: "Homestay",
    locationLabel: "Alleppey · 4.8 km from center",
    distanceFromCenterKm: 4.8,
    rating: 3.7,
    ratingLabel: "Good",
    reviewCount: 39,
    ratingBreakdown: { cleanliness: 3.8, location: 3.5, service: 3.9 },
    description:
      "A simple, affordable homestay set back from the main canal road, with easy access to the houseboat jetty for budget-conscious groups.",
    amenities: ["Wi-Fi", "Parking"],
    heroImage: IMG.genericHotel,
    galleryImages: [],
    reviews: [],
    freeCancellationAvailable: false,
    rooms: [standardTwin(1300), familySuite(2100, "Garden view")],
  },
  {
    id: "emerald-houseboat-resort",
    destinationId: "alleppey",
    name: "Emerald Houseboat Resort",
    propertyType: "Resort",
    locationLabel: "Alleppey · On the Punnamada backwaters",
    distanceFromCenterKm: 5.5,
    rating: 4.9,
    ratingLabel: "Exceptional",
    reviewCount: 57,
    ratingBreakdown: { cleanliness: 4.9, location: 4.9, service: 4.8 },
    description:
      "A luxury waterfront resort with stilted villas on the Punnamada backwaters and a private houseboat for guest cruises — demo listing for the premium end of the Alleppey range.",
    amenities: ["Pool", "Spa", "Wi-Fi", "Restaurant", "AC", "Power Backup", "Room Service", "Private Jetty"],
    heroImage: IMG.backwaterAlt,
    galleryImages: [IMG.paddyFieldPool, IMG.dining],
    reviews: [
      { author: "Kavya S.", date: "Feb 2024", text: "The private houseboat cruise included with the stay was the highlight of our trip." },
    ],
    freeCancellationAvailable: true,
    rooms: [
      deluxeDouble(9800, "Backwater view"),
      luxurySuite(15200, "Backwater view"),
    ],
  },

  // ---------- Thekkady ----------
  {
    id: "spice-grove-resort",
    destinationId: "thekkady",
    name: "Spice Grove Resort",
    propertyType: "Resort",
    locationLabel: "Thekkady · 1.8 km from center",
    distanceFromCenterKm: 1.8,
    rating: 4.7,
    ratingLabel: "Excellent",
    reviewCount: 88,
    ratingBreakdown: { cleanliness: 4.7, location: 4.9, service: 4.6 },
    description:
      "Set among working spice plantations at the edge of Periyar Tiger Reserve, with guided plantation walks.",
    amenities: ["Pool", "Wi-Fi", "Parking", "Restaurant", "AC", "Power Backup"],
    heroImage: IMG.poolCabanaDusk,
    galleryImages: [IMG.dining, IMG.hillCottagesPool],
    reviews: [
      { author: "Sanjay V.", date: "Dec 2023", text: "The plantation tour included in the stay was a highlight for our whole group." },
    ],
    freeCancellationAvailable: true,
    rooms: [
      deluxeDouble(3900, "Plantation view"),
      familySuite(6200, "Plantation view"),
      standardTwin(2600),
    ],
  },
  {
    id: "periyar-woods-homestay",
    destinationId: "thekkady",
    name: "Periyar Woods Homestay",
    propertyType: "Homestay",
    locationLabel: "Thekkady · 4.3 km from center",
    distanceFromCenterKm: 4.3,
    rating: 4.1,
    ratingLabel: "Very Good",
    reviewCount: 37,
    ratingBreakdown: { cleanliness: 4.2, location: 4.0, service: 4.4 },
    description: "A quiet forest-edge homestay run by a local family, popular with wildlife-focused groups.",
    amenities: ["Wi-Fi", "Parking", "Restaurant"],
    heroImage: IMG.poolDusk2,
    galleryImages: [],
    reviews: [
      { author: "Fathima N.", date: "Jun 2023", text: "Basic but comfortable, and the owners know the reserve inside out." },
    ],
    freeCancellationAvailable: false,
    rooms: [standardTwin(1700), familySuite(2700, "Forest view")],
  },
  {
    id: "thekkady-town-hotel",
    destinationId: "thekkady",
    name: "Thekkady Town Hotel",
    propertyType: "Hotel",
    locationLabel: "Thekkady · 1.1 km from center",
    distanceFromCenterKm: 1.1,
    rating: 4.0,
    ratingLabel: "Good",
    reviewCount: 58,
    ratingBreakdown: { cleanliness: 4.0, location: 4.2, service: 3.9 },
    description: "A dependable mid-range hotel in Thekkady town, a short drive from the Periyar reserve gate.",
    amenities: ["Wi-Fi", "Parking", "Restaurant", "AC", "Room Service"],
    heroImage: IMG.genericHotel,
    galleryImages: [IMG.dining],
    reviews: [
      { author: "Reshma P.", date: "Nov 2023", text: "Comfortable rooms and an easy base for visiting the reserve." },
    ],
    freeCancellationAvailable: true,
    rooms: [standardTwin(2200), deluxeDouble(3200, "Garden view")],
  },
  {
    id: "cardamom-county-luxury-resort",
    destinationId: "thekkady",
    name: "Cardamom County Luxury Resort",
    propertyType: "Resort",
    locationLabel: "Thekkady · 3.5 km from center",
    distanceFromCenterKm: 3.5,
    rating: 4.8,
    ratingLabel: "Exceptional",
    reviewCount: 49,
    ratingBreakdown: { cleanliness: 4.8, location: 4.7, service: 4.9 },
    description:
      "A luxury plantation resort with private pool cottages set inside a working cardamom and pepper estate — demo listing for the premium end of the Thekkady range.",
    amenities: ["Pool", "Spa", "Wi-Fi", "Parking", "Restaurant", "AC", "Power Backup", "Room Service"],
    heroImage: IMG.poolCabanaDusk,
    galleryImages: [IMG.hillCottagesPool, IMG.dining],
    reviews: [
      { author: "Nikhil J.", date: "Dec 2023", text: "The plantation cottages are stunning and breakfast was easily the best of our trip." },
    ],
    freeCancellationAvailable: true,
    rooms: [
      deluxeDouble(8800, "Plantation view"),
      luxurySuite(13500, "Plantation view"),
    ],
  },

  // ---------- Wayanad ----------
  {
    id: "wildlife-edge-resort",
    destinationId: "wayanad",
    name: "Wildlife Edge Resort",
    propertyType: "Resort",
    locationLabel: "Wayanad · 3.0 km from center",
    distanceFromCenterKm: 3.0,
    rating: 4.6,
    ratingLabel: "Excellent",
    reviewCount: 74,
    ratingBreakdown: { cleanliness: 4.6, location: 4.7, service: 4.5 },
    description: "A rainforest-adjacent resort with treehouse-style cottages overlooking the wildlife sanctuary.",
    amenities: ["Pool", "Wi-Fi", "Parking", "Restaurant", "AC", "Room Service"],
    heroImage: IMG.hillCottagesPool,
    galleryImages: [IMG.viewGoldenTerrace, IMG.dining],
    reviews: [
      { author: "Vikram J.", date: "Oct 2023", text: "Waking up to birdsong in the treehouse rooms was unforgettable." },
    ],
    freeCancellationAvailable: true,
    rooms: [deluxeDouble(4000, "Forest view"), familySuite(6500, "Forest view")],
  },
  {
    id: "green-canopy-homestay",
    destinationId: "wayanad",
    name: "Green Canopy Homestay",
    propertyType: "Homestay",
    locationLabel: "Wayanad · 6.2 km from center",
    distanceFromCenterKm: 6.2,
    rating: 4.0,
    ratingLabel: "Good",
    reviewCount: 29,
    ratingBreakdown: { cleanliness: 4.1, location: 3.9, service: 4.2 },
    description: "A coffee-estate homestay with simple rooms and shared verandas overlooking the plantation.",
    amenities: ["Wi-Fi", "Parking"],
    heroImage: IMG.genericHotel,
    galleryImages: [],
    reviews: [],
    freeCancellationAvailable: false,
    rooms: [standardTwin(1600), familySuite(2500, "Plantation view")],
  },
  {
    id: "wayanad-valley-hotel",
    destinationId: "wayanad",
    name: "Wayanad Valley Hotel",
    propertyType: "Hotel",
    locationLabel: "Wayanad · 2.2 km from center",
    distanceFromCenterKm: 2.2,
    rating: 4.0,
    ratingLabel: "Good",
    reviewCount: 52,
    ratingBreakdown: { cleanliness: 4.1, location: 4.0, service: 4.0 },
    description: "A straightforward hill-town hotel with valley-facing rooms, a convenient base for sanctuary visits.",
    amenities: ["Wi-Fi", "Parking", "Restaurant", "AC"],
    heroImage: IMG.genericHotel,
    galleryImages: [IMG.viewGoldenTerrace],
    reviews: [
      { author: "Manoj T.", date: "Oct 2023", text: "Good value, clean rooms, and close enough to the sanctuary for an early safari." },
    ],
    freeCancellationAvailable: true,
    rooms: [standardTwin(2000), deluxeDouble(3100, "Hill view")],
  },
  {
    id: "vythiri-rainforest-luxury-resort",
    destinationId: "wayanad",
    name: "Vythiri Rainforest Luxury Resort",
    propertyType: "Resort",
    locationLabel: "Wayanad · 6.0 km from center",
    distanceFromCenterKm: 6.0,
    rating: 4.9,
    ratingLabel: "Exceptional",
    reviewCount: 44,
    ratingBreakdown: { cleanliness: 4.9, location: 4.9, service: 4.8 },
    description:
      "A luxury rainforest resort with elevated treetop villas and a canopy spa deck — demo listing for the premium end of the Wayanad range.",
    amenities: ["Pool", "Spa", "Wi-Fi", "Parking", "Restaurant", "AC", "Power Backup", "Room Service"],
    heroImage: IMG.hillCottagesPool,
    galleryImages: [IMG.viewGoldenTerrace, IMG.dining],
    reviews: [
      { author: "Alisha F.", date: "Jan 2024", text: "Waking up in a treetop villa surrounded by rainforest was unreal." },
    ],
    freeCancellationAvailable: true,
    rooms: [
      deluxeDouble(9200, "Rainforest view"),
      luxurySuite(14000, "Rainforest view"),
    ],
  },

  // ---------- Kovalam ----------
  {
    id: "seashell-boutique-hotel",
    destinationId: "kovalam",
    name: "Seashell Boutique Hotel",
    propertyType: "Boutique Hotel",
    locationLabel: "Kovalam · 0.6 km from center",
    distanceFromCenterKm: 0.6,
    rating: 4.7,
    ratingLabel: "Excellent",
    reviewCount: 103,
    ratingBreakdown: { cleanliness: 4.8, location: 4.9, service: 4.5 },
    description: "Steps from Lighthouse Beach, with sea-facing rooms and a rooftop pool deck.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC", "Power Backup", "Room Service", "Elevator"],
    heroImage: IMG.poolCabanaDusk,
    galleryImages: [IMG.dining, IMG.paddyFieldPool],
    reviews: [
      { author: "Arjun P.", date: "Jan 2024", text: "Rooftop pool at sunset is unbeatable, and the beach is a two-minute walk." },
    ],
    freeCancellationAvailable: true,
    rooms: [deluxeDouble(4600, "Sea view"), familySuite(7400, "Sea view")],
  },
  {
    id: "lighthouse-heritage-inn",
    destinationId: "kovalam",
    name: "Lighthouse Heritage Inn",
    propertyType: "Heritage Stay",
    locationLabel: "Kovalam · 1.5 km from center",
    distanceFromCenterKm: 1.5,
    rating: 4.3,
    ratingLabel: "Very Good",
    reviewCount: 58,
    ratingBreakdown: { cleanliness: 4.4, location: 4.5, service: 4.2 },
    description: "A colonial-era inn near the historic lighthouse, with a shaded courtyard restaurant.",
    amenities: ["Wi-Fi", "Restaurant", "Parking", "Laundry"],
    heroImage: IMG.luxuryNight,
    galleryImages: [IMG.roomHeritage],
    reviews: [
      { author: "Nithya S.", date: "Feb 2024", text: "Full of old-world charm, and close enough to walk to the beach." },
    ],
    freeCancellationAvailable: true,
    rooms: [
      { ...deluxeDouble(3400, "Courtyard view"), id: "heritage-double", name: "Heritage Double Room", imageUrl: IMG.roomHeritage },
      standardTwin(2200),
    ],
  },
  {
    id: "kovalam-beach-budget-inn",
    destinationId: "kovalam",
    name: "Kovalam Beach Budget Inn",
    propertyType: "Hotel",
    locationLabel: "Kovalam · 1.8 km from center",
    distanceFromCenterKm: 1.8,
    rating: 3.8,
    ratingLabel: "Good",
    reviewCount: 64,
    ratingBreakdown: { cleanliness: 3.8, location: 3.7, service: 3.9 },
    description: "A simple, affordable inn a short auto ride from Lighthouse Beach, popular with backpacker groups.",
    amenities: ["Wi-Fi", "Parking", "Hot Water"],
    heroImage: IMG.budgetRoom,
    galleryImages: [],
    reviews: [],
    freeCancellationAvailable: false,
    rooms: [standardTwin(1800), familySuite(2800, "Street view")],
  },
  {
    id: "azure-coast-luxury-resort",
    destinationId: "kovalam",
    name: "Azure Coast Luxury Resort",
    propertyType: "Resort",
    locationLabel: "Kovalam · Beachfront",
    distanceFromCenterKm: 0.3,
    rating: 4.9,
    ratingLabel: "Exceptional",
    reviewCount: 72,
    ratingBreakdown: { cleanliness: 4.9, location: 5.0, service: 4.8 },
    description:
      "A luxury beachfront resort directly on Lighthouse Beach, with infinity pool, spa and private cabanas — demo listing for the premium end of the Kovalam range.",
    amenities: ["Pool", "Spa", "Wi-Fi", "Restaurant", "AC", "Power Backup", "Room Service", "Beachfront"],
    heroImage: IMG.poolCabanaDusk,
    galleryImages: [IMG.paddyFieldPool, IMG.dining],
    reviews: [
      { author: "Rohan V.", date: "Feb 2024", text: "Right on the beach with an incredible infinity pool — pricey but worth it for a special trip." },
    ],
    freeCancellationAvailable: true,
    rooms: [
      deluxeDouble(11500, "Sea view"),
      luxurySuite(17500, "Sea view"),
    ],
  },

  // ---------- Kochi ----------
  {
    id: "kochi-city-budget-inn",
    destinationId: "kochi",
    name: "Kochi City Budget Inn",
    propertyType: "Hotel",
    locationLabel: "Kochi · 2.6 km from Fort Kochi",
    distanceFromCenterKm: 2.6,
    rating: 3.7,
    ratingLabel: "Good",
    reviewCount: 58,
    ratingBreakdown: { cleanliness: 3.8, location: 3.6, service: 3.8 },
    description: "A simple city hotel close to the Ernakulam boat jetty, a practical base for an overnight stop before or after the rest of the route.",
    amenities: ["Wi-Fi", "Parking", "Hot Water", "AC"],
    heroImage: IMG.budgetRoom,
    galleryImages: [],
    reviews: [],
    freeCancellationAvailable: false,
    rooms: [standardTwin(1600), familySuite(2600, "City view")],
  },
  {
    id: "fort-kochi-heritage-inn",
    destinationId: "kochi",
    name: "Fort Kochi Heritage Inn",
    propertyType: "Heritage Stay",
    locationLabel: "Kochi · 400 m from Chinese Fishing Nets",
    distanceFromCenterKm: 0.4,
    rating: 4.5,
    ratingLabel: "Excellent",
    reviewCount: 241,
    ratingBreakdown: { cleanliness: 4.6, location: 4.8, service: 4.3 },
    description: "A restored Dutch-era townhouse in Fort Kochi's heritage quarter, a short stroll from the waterfront.",
    amenities: ["Wi-Fi", "Restaurant", "Parking", "AC", "Laundry"],
    heroImage: IMG.roomHeritage,
    galleryImages: [IMG.luxuryNight, IMG.dining],
    reviews: [
      { author: "Arjun M.", date: "Sep 2023", text: "Full of old-world charm — the courtyard rooms are gorgeous and the location can't be beaten." },
    ],
    freeCancellationAvailable: true,
    rooms: [
      { ...deluxeDouble(4400, "Courtyard view"), id: "heritage-double", name: "Heritage Double Room", imageUrl: IMG.roomHeritage },
      { ...luxurySuite(6900, "Courtyard view"), id: "courtyard-suite", name: "Courtyard Suite" },
    ],
  },
  {
    id: "kochi-marina-luxury-resort",
    destinationId: "kochi",
    name: "Kochi Marina Luxury Resort",
    propertyType: "Resort",
    locationLabel: "Kochi · Marine Drive waterfront",
    distanceFromCenterKm: 1.0,
    rating: 4.8,
    ratingLabel: "Exceptional",
    reviewCount: 88,
    ratingBreakdown: { cleanliness: 4.8, location: 4.9, service: 4.7 },
    description:
      "A luxury waterfront resort on Marine Drive with harbor-view suites and a rooftop infinity pool — demo listing for the premium end of the Kochi range.",
    amenities: ["Pool", "Spa", "Wi-Fi", "Restaurant", "AC", "Power Backup", "Room Service", "Elevator"],
    heroImage: IMG.marinaFront,
    galleryImages: [IMG.poolDusk2, IMG.dining],
    reviews: [
      { author: "Sneha V.", date: "Mar 2024", text: "The harbor views from the rooftop pool at sunset were unbeatable." },
    ],
    freeCancellationAvailable: true,
    rooms: [
      deluxeDouble(12000, "Marina view"),
      luxurySuite(18000, "Marina view"),
    ],
  },

  // ---------- Sabarimala ----------
  // NOTE: mock/demo entries only — not real establishments. Pamba is the
  // trek base camp referenced in the pilgrimage templates' itineraries but
  // isn't a separately selectable destination in this app's destination
  // model, so Pamba-area lodging is tagged under "sabarimala", the actual
  // destination id the organizer selects.
  {
    id: "sannidhanam-pilgrim-lodge",
    destinationId: "sabarimala",
    name: "Sannidhanam Pilgrim Lodge (Demo)",
    propertyType: "Homestay",
    locationLabel: "Sabarimala · Near Sannidhanam",
    distanceFromCenterKm: 0.5,
    rating: 3.9,
    ratingLabel: "Good",
    reviewCount: 84,
    ratingBreakdown: { cleanliness: 3.9, location: 4.3, service: 3.8 },
    description: "Demo catalog entry — basic shared pilgrim lodging close to the Sannidhanam, for groups needing simple overnight arrangements.",
    amenities: ["Group Seating", "Basic Bedding"],
    heroImage: IMG.genericHotel,
    galleryImages: [],
    reviews: [],
    freeCancellationAvailable: false,
    rooms: [standardTwin(1200), familySuite(2200, "Hillside")],
  },
  {
    id: "pamba-riverside-guesthouse",
    destinationId: "sabarimala",
    name: "Pamba Riverside Guesthouse (Demo)",
    propertyType: "Homestay",
    locationLabel: "Pamba base camp",
    distanceFromCenterKm: 4.5,
    rating: 3.8,
    ratingLabel: "Good",
    reviewCount: 61,
    ratingBreakdown: { cleanliness: 3.8, location: 4.0, service: 3.7 },
    description: "Demo catalog entry — simple guesthouse rooms at the Pamba base camp, before the trek up to Sannidhanam.",
    amenities: ["Parking"],
    heroImage: IMG.genericHotel,
    galleryImages: [],
    reviews: [],
    freeCancellationAvailable: false,
    rooms: [standardTwin(1100), familySuite(1900, "River view")],
  },

  // ---------- Guruvayur ----------
  {
    id: "guruvayur-heritage-stay",
    destinationId: "guruvayur",
    name: "Guruvayur Heritage Stay (Demo)",
    propertyType: "Heritage Stay",
    locationLabel: "Guruvayur · 0.6 km from temple",
    distanceFromCenterKm: 0.6,
    rating: 4.3,
    ratingLabel: "Very Good",
    reviewCount: 142,
    ratingBreakdown: { cleanliness: 4.4, location: 4.6, service: 4.1 },
    description: "Demo catalog entry — a traditional Kerala-style heritage stay a short walk from the temple.",
    amenities: ["Wi-Fi", "Restaurant", "Parking", "AC"],
    heroImage: IMG.genericHotel,
    galleryImages: [IMG.roomHeritage],
    reviews: [],
    freeCancellationAvailable: true,
    rooms: [
      { ...deluxeDouble(2800, "Courtyard view"), id: "heritage-double", name: "Heritage Double Room", imageUrl: IMG.roomHeritage },
      familySuite(4200, "Courtyard view"),
    ],
  },
  {
    id: "krishna-nivas-guest-home",
    destinationId: "guruvayur",
    name: "Krishna Nivas Guest Home (Demo)",
    propertyType: "Homestay",
    locationLabel: "Guruvayur · 1.4 km from temple",
    distanceFromCenterKm: 1.4,
    rating: 4.0,
    ratingLabel: "Very Good",
    reviewCount: 77,
    ratingBreakdown: { cleanliness: 4.1, location: 3.9, service: 4.2 },
    description: "Demo catalog entry — a family-run guest home popular with pilgrim groups visiting the temple.",
    amenities: ["Wi-Fi", "Parking"],
    heroImage: IMG.genericHotel,
    galleryImages: [],
    reviews: [],
    freeCancellationAvailable: false,
    rooms: [standardTwin(1500), familySuite(2600, "Garden view")],
  },

  // ---------- Erumeli ----------
  {
    id: "erumeli-trailhead-lodge",
    destinationId: "erumeli",
    name: "Erumeli Trailhead Lodge (Demo)",
    propertyType: "Homestay",
    locationLabel: "Erumeli · Near Vavar Palli",
    distanceFromCenterKm: 0.7,
    rating: 3.9,
    ratingLabel: "Good",
    reviewCount: 53,
    ratingBreakdown: { cleanliness: 3.9, location: 4.2, service: 3.8 },
    description: "Demo catalog entry — simple lodging for groups starting the traditional route from Erumeli.",
    amenities: ["Parking", "Group Seating"],
    heroImage: IMG.genericHotel,
    galleryImages: [],
    reviews: [],
    freeCancellationAvailable: false,
    rooms: [standardTwin(1300), familySuite(2100, "Hillside")],
  },

  // ---------- Chottanikkara ----------
  {
    id: "chottanikkara-devi-guesthouse",
    destinationId: "chottanikkara",
    name: "Chottanikkara Devi Guesthouse (Demo)",
    propertyType: "Homestay",
    locationLabel: "Chottanikkara · 0.5 km from temple",
    distanceFromCenterKm: 0.5,
    rating: 4.1,
    ratingLabel: "Very Good",
    reviewCount: 68,
    ratingBreakdown: { cleanliness: 4.2, location: 4.4, service: 4.0 },
    description: "Demo catalog entry — a modest guesthouse close to the Chottanikkara temple.",
    amenities: ["Wi-Fi", "Parking"],
    heroImage: IMG.genericHotel,
    galleryImages: [],
    reviews: [],
    freeCancellationAvailable: true,
    rooms: [standardTwin(1400), familySuite(2400, "Garden view")],
  },

  // ---------- Ambalapuzha ----------
  {
    id: "ambalapuzha-heritage-inn",
    destinationId: "ambalapuzha",
    name: "Ambalapuzha Heritage Inn (Demo)",
    propertyType: "Heritage Stay",
    locationLabel: "Ambalapuzha · 0.4 km from temple",
    distanceFromCenterKm: 0.4,
    rating: 4.2,
    ratingLabel: "Very Good",
    reviewCount: 91,
    ratingBreakdown: { cleanliness: 4.3, location: 4.5, service: 4.0 },
    description: "Demo catalog entry — a heritage-style inn near the Ambalapuzha Sri Krishna Temple.",
    amenities: ["Wi-Fi", "Restaurant", "Parking"],
    heroImage: IMG.genericHotel,
    galleryImages: [IMG.roomHeritage],
    reviews: [],
    freeCancellationAvailable: true,
    rooms: [
      { ...deluxeDouble(2600, "Temple view"), id: "heritage-double", name: "Heritage Double Room", imageUrl: IMG.roomHeritage },
      standardTwin(1600),
    ],
  },

  // ========== Inventory expansion (demo-inventory-expansion task) ==========
  // ---------- Kochi (expansion) ----------
  {
    id: "kochi-hotel-04", destinationId: "kochi", name: "Marine Drive Business Hotel", propertyType: "Hotel",
    locationLabel: "Kochi · 1.5 km from Marine Drive", distanceFromCenterKm: 1.5, rating: 4.0, ratingLabel: "Very Good", reviewCount: 112,
    ratingBreakdown: { cleanliness: 4.1, location: 4.3, service: 3.9 },
    description: "A practical mid-range hotel near Marine Drive, popular with business travelers and groups passing through Ernakulam.",
    amenities: ["Wi-Fi", "Parking", "Restaurant", "AC", "Room Service"], heroImage: IMG.marinaFront, galleryImages: [IMG.dining],
    reviews: [{ author: "Ganesh P.", date: "Apr 2024", text: "Clean, central, and easy to get an auto from." }],
    freeCancellationAvailable: true, rooms: [standardTwin(2200), deluxeDouble(3400, "City view")],
  },
  {
    id: "kochi-hotel-05", destinationId: "kochi", name: "Jew Town Boutique Stay", propertyType: "Boutique Hotel",
    locationLabel: "Kochi · 300 m from Jew Town", distanceFromCenterKm: 0.3, rating: 4.4, ratingLabel: "Excellent", reviewCount: 67,
    ratingBreakdown: { cleanliness: 4.5, location: 4.8, service: 4.2 },
    description: "A small design-forward boutique stay tucked into Mattancherry's antique quarter, steps from the spice markets.",
    amenities: ["Wi-Fi", "AC", "Restaurant"], heroImage: IMG.roomHeritage, galleryImages: [IMG.heritageFacade, IMG.dining],
    reviews: [{ author: "Lakshmi V.", date: "Feb 2024", text: "So much character, and the location for exploring Mattancherry is unbeatable." }],
    freeCancellationAvailable: true, rooms: [heritageTwin(3800, "Street view"), premiumCottage(5600, "Courtyard view")],
  },
  {
    id: "kochi-hotel-06", destinationId: "kochi", name: "Mattancherry Spice Homestay", propertyType: "Homestay",
    locationLabel: "Kochi · 1.1 km from Mattancherry Palace", distanceFromCenterKm: 1.1, rating: 4.1, ratingLabel: "Very Good", reviewCount: 44,
    ratingBreakdown: { cleanliness: 4.2, location: 4.3, service: 4.1 },
    description: "A family-run homestay above a working spice trading shop, with home-cooked Kerala breakfasts.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [{ author: "Rohit S.", date: "Jan 2024", text: "Loved the smell of spices from the shop downstairs — unique stay." }],
    freeCancellationAvailable: false, rooms: [standardTwin(1700), familySuite(2800, "Street view")],
  },
  {
    id: "kochi-hotel-07", destinationId: "kochi", name: "Willingdon Island Business Suites", propertyType: "Hotel",
    locationLabel: "Kochi · Willingdon Island", distanceFromCenterKm: 3.4, rating: 4.2, ratingLabel: "Very Good", reviewCount: 98,
    ratingBreakdown: { cleanliness: 4.3, location: 4.0, service: 4.3 },
    description: "Harbor-facing business suites on Willingdon Island, convenient for the port and naval base area.",
    amenities: ["Wi-Fi", "AC", "Restaurant", "Room Service", "Elevator"], heroImage: IMG.marinaFront, galleryImages: [IMG.dining, IMG.poolDusk2],
    reviews: [{ author: "Deepa K.", date: "Mar 2024", text: "Quiet, professional, and the harbor view from the room was a nice surprise." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(4800, "Harbor view"), familySuite(7200, "Harbor view")],
  },
  {
    id: "kochi-hotel-08", destinationId: "kochi", name: "Vypin Beach Resort", propertyType: "Resort",
    locationLabel: "Kochi · Vypin Island beachfront", distanceFromCenterKm: 8.2, rating: 4.5, ratingLabel: "Excellent", reviewCount: 73,
    ratingBreakdown: { cleanliness: 4.5, location: 4.6, service: 4.4 },
    description: "A quieter beachfront resort across the ferry on Vypin Island, with a pool facing the Arabian Sea.",
    amenities: ["Pool", "Wi-Fi", "Parking", "Restaurant", "AC", "Room Service"], heroImage: IMG.beachfront, galleryImages: [IMG.poolCabanaDusk, IMG.dining],
    reviews: [{ author: "Anoop R.", date: "Dec 2023", text: "Felt far from the city crowds despite being a short ferry ride away." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(5200, "Sea view"), familySuite(7800, "Sea view")],
  },
  {
    id: "kochi-hotel-09", destinationId: "kochi", name: "Ernakulam Junction Inn", propertyType: "Hotel",
    locationLabel: "Kochi · 500 m from Ernakulam Junction", distanceFromCenterKm: 0.5, rating: 3.6, ratingLabel: "Good", reviewCount: 81,
    ratingBreakdown: { cleanliness: 3.7, location: 4.0, service: 3.5 },
    description: "A no-frills hotel right by the railway junction, built for travelers catching an early train or bus.",
    amenities: ["Wi-Fi", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1400), familySuite(2300, "Street view")],
  },
  {
    id: "kochi-hotel-10", destinationId: "kochi", name: "Bolgatty Palace Heritage Hotel", propertyType: "Heritage Stay",
    locationLabel: "Kochi · Bolgatty Island", distanceFromCenterKm: 4.0, rating: 4.6, ratingLabel: "Excellent", reviewCount: 59,
    ratingBreakdown: { cleanliness: 4.6, location: 4.5, service: 4.7 },
    description: "A 17th-century Dutch palace turned heritage hotel on its own island, set in landscaped gardens with a backwater-facing pool.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC", "Parking", "Laundry"], heroImage: IMG.heritageFacade, galleryImages: [IMG.poolDusk2, IMG.dining],
    reviews: [{ author: "Teena J.", date: "Nov 2023", text: "Felt like stepping into history — the gardens and the pool view are gorgeous." }],
    freeCancellationAvailable: true, rooms: [heritageTwin(5400, "Garden view"), premiumCottage(8200, "Backwater view")],
  },
  {
    id: "kochi-hotel-11", destinationId: "kochi", name: "Lulu Grand Boutique Hotel", propertyType: "Boutique Hotel",
    locationLabel: "Kochi · Edappally", distanceFromCenterKm: 6.5, rating: 4.3, ratingLabel: "Very Good", reviewCount: 104,
    ratingBreakdown: { cleanliness: 4.4, location: 4.1, service: 4.4 },
    description: "A sleek city-side boutique hotel near the main shopping districts, popular with groups doing a Kochi stopover.",
    amenities: ["Wi-Fi", "AC", "Restaurant", "Room Service", "Elevator"], heroImage: IMG.genericHotel, galleryImages: [IMG.dining],
    reviews: [{ author: "Farhan A.", date: "Feb 2024", text: "Modern rooms and close to everything we needed for a quick stopover." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(4200, "City view"), familySuite(6400, "City view")],
  },
  {
    id: "kochi-hotel-12", destinationId: "kochi", name: "Kochi Backwater Homestay", propertyType: "Homestay",
    locationLabel: "Kochi · Kumbalangi village", distanceFromCenterKm: 12.0, rating: 4.4, ratingLabel: "Excellent", reviewCount: 36,
    ratingBreakdown: { cleanliness: 4.5, location: 4.2, service: 4.6 },
    description: "A backwater-facing homestay in Kumbalangi, Kerala's first model fishing village, with canoe trips arranged by the hosts.",
    amenities: ["Wi-Fi", "Parking", "Restaurant"], heroImage: IMG.backwaterAlt, galleryImages: [IMG.paddyFieldPool],
    reviews: [{ author: "Nisha M.", date: "Jan 2024", text: "The canoe trip through the mangroves arranged by our hosts was the best part of our Kochi stay." }],
    freeCancellationAvailable: false, rooms: [standardTwin(2000), familySuite(3200, "Backwater view")],
  },

  // ---------- Munnar (expansion) ----------
  {
    id: "munnar-hotel-05", destinationId: "munnar", name: "Rose Garden Resort", propertyType: "Resort",
    locationLabel: "Munnar · 3.8 km from center", distanceFromCenterKm: 3.8, rating: 4.3, ratingLabel: "Very Good", reviewCount: 91,
    ratingBreakdown: { cleanliness: 4.3, location: 4.2, service: 4.4 },
    description: "A mid-range resort built around terraced rose gardens, with easy access to Munnar's main viewpoints.",
    amenities: ["Pool", "Wi-Fi", "Parking", "Restaurant", "AC"], heroImage: IMG.hillCottagesPool, galleryImages: [IMG.viewGoldenTerrace],
    reviews: [{ author: "Keerthi R.", date: "Sep 2023", text: "Gardens were beautiful and the staff arranged all our sightseeing." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(4500, "Garden view"), familySuite(6900, "Garden view")],
  },
  {
    id: "munnar-hotel-06", destinationId: "munnar", name: "Tea Bud Boutique Hotel", propertyType: "Boutique Hotel",
    locationLabel: "Munnar · 2.0 km from center", distanceFromCenterKm: 2.0, rating: 4.5, ratingLabel: "Excellent", reviewCount: 53,
    ratingBreakdown: { cleanliness: 4.6, location: 4.5, service: 4.5 },
    description: "A small design hotel perched above a working tea factory, with floor-to-ceiling views of the estates.",
    amenities: ["Wi-Fi", "Restaurant", "AC", "Parking"], heroImage: IMG.hillsideAlt, galleryImages: [IMG.viewGoldenTerrace, IMG.dining],
    reviews: [{ author: "Megha S.", date: "Oct 2023", text: "The tea-estate views from our room were better than any photo." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(5200, "Tea estate view"), premiumCottage(7600, "Tea estate view")],
  },
  {
    id: "munnar-hotel-07", destinationId: "munnar", name: "Misty Meadows Homestay", propertyType: "Homestay",
    locationLabel: "Munnar · 6.5 km from center", distanceFromCenterKm: 6.5, rating: 4.0, ratingLabel: "Very Good", reviewCount: 32,
    ratingBreakdown: { cleanliness: 4.1, location: 3.8, service: 4.3 },
    description: "A hilltop homestay wrapped in morning mist, with a family kitchen serving Kerala breakfast on the veranda.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1600), familySuite(2600, "Hill view")],
  },
  {
    id: "munnar-hotel-08", destinationId: "munnar", name: "Kolukkumalai View Lodge", propertyType: "Hotel",
    locationLabel: "Munnar · 11 km from center, near Kolukkumalai", distanceFromCenterKm: 11.0, rating: 3.9, ratingLabel: "Good", reviewCount: 48,
    ratingBreakdown: { cleanliness: 3.9, location: 4.2, service: 3.7 },
    description: "A simple lodge close to the Kolukkumalai sunrise viewpoint, geared toward early-start trekking groups.",
    amenities: ["Wi-Fi", "Parking", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1700), familySuite(2700, "Hill view")],
  },
  {
    id: "munnar-hotel-09", destinationId: "munnar", name: "Eastend Heritage Bungalow", propertyType: "Heritage Stay",
    locationLabel: "Munnar · 1.2 km from center", distanceFromCenterKm: 1.2, rating: 4.4, ratingLabel: "Excellent", reviewCount: 67,
    ratingBreakdown: { cleanliness: 4.4, location: 4.6, service: 4.3 },
    description: "A restored British-era planter's bungalow close to town, with wood-panelled rooms and a fireplace lounge.",
    amenities: ["Wi-Fi", "Restaurant", "Parking", "Laundry"], heroImage: IMG.roomHeritage, galleryImages: [IMG.heritageFacade],
    reviews: [{ author: "Vivek N.", date: "Nov 2023", text: "The fireplace lounge in the evening was the perfect end to a day of sightseeing." }],
    freeCancellationAvailable: true, rooms: [heritageTwin(4000, "Garden view"), premiumCottage(6200, "Garden view")],
  },
  {
    id: "munnar-hotel-10", destinationId: "munnar", name: "Devikulam Lakeside Resort", propertyType: "Resort",
    locationLabel: "Munnar · 9 km from center, near Devikulam Lake", distanceFromCenterKm: 9.0, rating: 4.6, ratingLabel: "Excellent", reviewCount: 55,
    ratingBreakdown: { cleanliness: 4.6, location: 4.7, service: 4.5 },
    description: "A quiet lakeside resort near Devikulam, away from Munnar's busier center.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "Parking", "AC"], heroImage: IMG.hillCottagesPool, galleryImages: [IMG.poolCabanaDusk, IMG.dining],
    reviews: [{ author: "Aparna B.", date: "Dec 2023", text: "So peaceful compared to central Munnar, and the lake walk nearby is lovely." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(4800, "Lake view"), familySuite(7200, "Lake view")],
  },
  {
    id: "munnar-hotel-11", destinationId: "munnar", name: "Pothamedu Hilltop Homestay", propertyType: "Homestay",
    locationLabel: "Munnar · 4.0 km from center", distanceFromCenterKm: 4.0, rating: 3.8, ratingLabel: "Good", reviewCount: 21,
    ratingBreakdown: { cleanliness: 3.9, location: 3.7, service: 4.0 },
    description: "A budget hilltop homestay near the Pothamedu viewpoint, simple rooms with wide valley views.",
    amenities: ["Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1300), familySuite(2100, "Valley view")],
  },
  {
    id: "munnar-hotel-12", destinationId: "munnar", name: "Chithirapuram Plantation Stay", propertyType: "Heritage Stay",
    locationLabel: "Munnar · 8 km from center", distanceFromCenterKm: 8.0, rating: 4.3, ratingLabel: "Very Good", reviewCount: 38,
    ratingBreakdown: { cleanliness: 4.3, location: 4.1, service: 4.4 },
    description: "A historic plantation club converted into a quiet heritage stay, among some of Munnar's oldest tea bushes.",
    amenities: ["Wi-Fi", "Restaurant", "Parking"], heroImage: IMG.heritageFacade, galleryImages: [IMG.viewGoldenTerrace],
    reviews: [{ author: "Sarath M.", date: "Jan 2024", text: "You can feel the plantation history here — a very different Munnar experience." }],
    freeCancellationAvailable: true, rooms: [heritageTwin(3600, "Plantation view"), familySuite(5400, "Plantation view")],
  },
  {
    id: "munnar-hotel-13", destinationId: "munnar", name: "Top Station Budget Rooms", propertyType: "Hotel",
    locationLabel: "Munnar · 2.8 km from center", distanceFromCenterKm: 2.8, rating: 3.5, ratingLabel: "Good", reviewCount: 40,
    ratingBreakdown: { cleanliness: 3.6, location: 3.5, service: 3.5 },
    description: "A very basic, very affordable stopover for groups prioritizing budget over amenities.",
    amenities: ["Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1200)],
  },

  // ---------- Alleppey (expansion) ----------
  {
    id: "alleppey-hotel-05", destinationId: "alleppey", name: "Punnamada Lake Resort", propertyType: "Resort",
    locationLabel: "Alleppey · On Punnamada Lake", distanceFromCenterKm: 4.5, rating: 4.5, ratingLabel: "Excellent", reviewCount: 83,
    ratingBreakdown: { cleanliness: 4.5, location: 4.7, service: 4.4 },
    description: "Lakeside cottages facing the Nehru Trophy boat race course, with a jetty for sunset cruises.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC", "Private Jetty"], heroImage: IMG.backwaterHouseboat, galleryImages: [IMG.paddyFieldPool, IMG.dining],
    reviews: [{ author: "Jithin K.", date: "Oct 2023", text: "Watching the sunset from the jetty was unforgettable." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(5400, "Lake view"), familySuite(8200, "Lake view")],
  },
  {
    id: "alleppey-hotel-06", destinationId: "alleppey", name: "Vembanad Boutique Villas", propertyType: "Boutique Hotel",
    locationLabel: "Alleppey · 2.3 km from center", distanceFromCenterKm: 2.3, rating: 4.6, ratingLabel: "Excellent", reviewCount: 49,
    ratingBreakdown: { cleanliness: 4.7, location: 4.5, service: 4.6 },
    description: "Individually designed villas on Vembanad Lake, each with a private plunge pool.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC"], heroImage: IMG.backwaterAlt, galleryImages: [IMG.poolDusk2],
    reviews: [{ author: "Swetha R.", date: "Feb 2024", text: "Our villa's private pool overlooking the lake made the whole trip feel special." }],
    freeCancellationAvailable: true, rooms: [premiumCottage(7800, "Lake view")],
  },
  {
    id: "alleppey-hotel-07", destinationId: "alleppey", name: "Kuttanad Paddy Homestay", propertyType: "Homestay",
    locationLabel: "Alleppey · 7 km from center, Kuttanad", distanceFromCenterKm: 7.0, rating: 4.2, ratingLabel: "Very Good", reviewCount: 37,
    ratingBreakdown: { cleanliness: 4.2, location: 4.0, service: 4.5 },
    description: "A working farmhouse below sea level in Kuttanad, with canoe rides through the paddy canals.",
    amenities: ["Wi-Fi", "Parking", "Restaurant"], heroImage: IMG.paddyFieldPool, galleryImages: [],
    reviews: [{ author: "Bibin T.", date: "Nov 2023", text: "The canoe ride through the paddy fields was a highlight of our whole Kerala trip." }],
    freeCancellationAvailable: false, rooms: [standardTwin(1800), familySuite(2900, "Paddy field view")],
  },
  {
    id: "alleppey-hotel-08", destinationId: "alleppey", name: "Alleppey Beach Hotel", propertyType: "Hotel",
    locationLabel: "Alleppey · Alappuzha Beach", distanceFromCenterKm: 2.0, rating: 3.9, ratingLabel: "Good", reviewCount: 72,
    ratingBreakdown: { cleanliness: 3.9, location: 4.1, service: 3.8 },
    description: "A straightforward hotel a short walk from Alappuzha Beach and its old pier.",
    amenities: ["Wi-Fi", "Parking", "Restaurant", "AC"], heroImage: IMG.beachfront, galleryImages: [],
    reviews: [], freeCancellationAvailable: true, rooms: [standardTwin(2100), deluxeDouble(3300, "Beach-adjacent")],
  },
  {
    id: "alleppey-hotel-09", destinationId: "alleppey", name: "Nehru Trophy Riverside Inn", propertyType: "Hotel",
    locationLabel: "Alleppey · 3 km from center", distanceFromCenterKm: 3.0, rating: 3.6, ratingLabel: "Good", reviewCount: 45,
    ratingBreakdown: { cleanliness: 3.6, location: 3.9, service: 3.5 },
    description: "A budget riverside inn popular during the Nehru Trophy Boat Race season, simple and central.",
    amenities: ["Wi-Fi", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1400), familySuite(2200, "River view")],
  },
  {
    id: "alleppey-hotel-10", destinationId: "alleppey", name: "Marari Beach Resort", propertyType: "Resort",
    locationLabel: "Alleppey · Mararikulam beach", distanceFromCenterKm: 14.0, rating: 4.8, ratingLabel: "Exceptional", reviewCount: 66,
    ratingBreakdown: { cleanliness: 4.8, location: 4.9, service: 4.7 },
    description: "A premium beachfront resort at Marari, with thatched-roof cottages and an Ayurvedic spa right on the sand.",
    amenities: ["Pool", "Spa", "Wi-Fi", "Restaurant", "AC", "Beachfront"], heroImage: IMG.beachfront, galleryImages: [IMG.poolCabanaDusk, IMG.dining],
    reviews: [{ author: "Harish D.", date: "Jan 2024", text: "The beach here is so much quieter than central Alleppey — exactly what we wanted." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(10500, "Sea view"), luxurySuite(16000, "Sea view")],
  },
  {
    id: "alleppey-hotel-11", destinationId: "alleppey", name: "Changanacherry Road Homestay", propertyType: "Homestay",
    locationLabel: "Alleppey · 5 km from center", distanceFromCenterKm: 5.0, rating: 3.7, ratingLabel: "Good", reviewCount: 19,
    ratingBreakdown: { cleanliness: 3.8, location: 3.5, service: 3.9 },
    description: "A simple roadside homestay convenient for an early houseboat departure.",
    amenities: ["Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1200)],
  },
  {
    id: "alleppey-hotel-12", destinationId: "alleppey", name: "Finishing Point Heritage Inn", propertyType: "Heritage Stay",
    locationLabel: "Alleppey · Near the boat race finishing point", distanceFromCenterKm: 1.8, rating: 4.3, ratingLabel: "Very Good", reviewCount: 41,
    ratingBreakdown: { cleanliness: 4.4, location: 4.5, service: 4.2 },
    description: "A restored canal-side merchant's house right by the boat race finishing point.",
    amenities: ["Wi-Fi", "Restaurant", "Parking"], heroImage: IMG.roomHeritage, galleryImages: [IMG.heritageFacade],
    reviews: [{ author: "Sony A.", date: "Dec 2023", text: "Watched the canal go by from our window all evening — lovely spot." }],
    freeCancellationAvailable: true, rooms: [heritageTwin(3800, "Canal view"), familySuite(5600, "Canal view")],
  },
  {
    id: "alleppey-hotel-13", destinationId: "alleppey", name: "Kainakary Canal Cottages", propertyType: "Boutique Hotel",
    locationLabel: "Alleppey · Kainakary village", distanceFromCenterKm: 6.0, rating: 4.5, ratingLabel: "Excellent", reviewCount: 34,
    ratingBreakdown: { cleanliness: 4.6, location: 4.5, service: 4.5 },
    description: "A handful of design cottages along a quiet Kainakary canal, well away from the main houseboat traffic.",
    amenities: ["Wi-Fi", "Restaurant", "AC"], heroImage: IMG.backwaterAlt, galleryImages: [IMG.dining],
    reviews: [{ author: "Resmi G.", date: "Feb 2024", text: "So peaceful — just canal sounds and birdlife all around." }],
    freeCancellationAvailable: true, rooms: [premiumCottage(6400, "Canal view")],
  },

  // ---------- Thekkady (expansion) ----------
  {
    id: "thekkady-hotel-05", destinationId: "thekkady", name: "Periyar Lake View Resort", propertyType: "Resort",
    locationLabel: "Thekkady · 2.5 km from Periyar reserve", distanceFromCenterKm: 2.5, rating: 4.4, ratingLabel: "Excellent", reviewCount: 69,
    ratingBreakdown: { cleanliness: 4.4, location: 4.6, service: 4.3 },
    description: "A resort overlooking Periyar Lake with cottages positioned for sunrise boat-safari views.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC", "Parking"], heroImage: IMG.poolCabanaDusk, galleryImages: [IMG.hillCottagesPool],
    reviews: [{ author: "Ajith V.", date: "Nov 2023", text: "Woke up to elephants near the lake from our balcony — amazing." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(4600, "Lake view"), familySuite(7000, "Lake view")],
  },
  {
    id: "thekkady-hotel-06", destinationId: "thekkady", name: "Vandanmedu Pepper Homestay", propertyType: "Homestay",
    locationLabel: "Thekkady · 9 km from center", distanceFromCenterKm: 9.0, rating: 4.0, ratingLabel: "Very Good", reviewCount: 22,
    ratingBreakdown: { cleanliness: 4.1, location: 3.8, service: 4.3 },
    description: "A pepper-estate homestay near Vandanmedu, Asia's largest pepper auction center.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1500), familySuite(2400, "Estate view")],
  },
  {
    id: "thekkady-hotel-07", destinationId: "thekkady", name: "Kumily Town Budget Inn", propertyType: "Hotel",
    locationLabel: "Thekkady · Kumily town center", distanceFromCenterKm: 0.5, rating: 3.6, ratingLabel: "Good", reviewCount: 55,
    ratingBreakdown: { cleanliness: 3.6, location: 3.9, service: 3.5 },
    description: "A budget hotel right in Kumily town, close to the spice shops and reserve gate.",
    amenities: ["Wi-Fi", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1600), familySuite(2500, "Street view")],
  },
  {
    id: "thekkady-hotel-08", destinationId: "thekkady", name: "Thekkady Elephant Junction Resort", propertyType: "Resort",
    locationLabel: "Thekkady · 3.2 km from center", distanceFromCenterKm: 3.2, rating: 4.3, ratingLabel: "Very Good", reviewCount: 58,
    ratingBreakdown: { cleanliness: 4.3, location: 4.4, service: 4.2 },
    description: "A resort adjoining an elephant camp, with optional elephant-bathing sessions for guests.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "Parking", "AC"], heroImage: IMG.hillCottagesPool, galleryImages: [IMG.dining],
    reviews: [{ author: "Rajesh M.", date: "Oct 2023", text: "The elephant camp next door was a highlight for our kids." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(4300, "Garden view"), familySuite(6600, "Garden view")],
  },
  {
    id: "thekkady-hotel-09", destinationId: "thekkady", name: "Gavi Forest Lodge", propertyType: "Homestay",
    locationLabel: "Thekkady · 28 km from center, Gavi", distanceFromCenterKm: 28.0, rating: 4.5, ratingLabel: "Excellent", reviewCount: 29,
    ratingBreakdown: { cleanliness: 4.4, location: 4.8, service: 4.5 },
    description: "A remote forest department lodge deep in the Gavi eco-tourism zone, popular with serious birders.",
    amenities: ["Parking"], heroImage: IMG.forestVilla, galleryImages: [],
    reviews: [{ author: "Deepak R.", date: "Dec 2023", text: "Remote, basic, and absolutely worth it for the birdlife alone." }],
    freeCancellationAvailable: false, rooms: [standardTwin(2000), familySuite(3200, "Forest view")],
  },
  {
    id: "thekkady-hotel-10", destinationId: "thekkady", name: "Chellarkovil View Cottages", propertyType: "Boutique Hotel",
    locationLabel: "Thekkady · 15 km from center", distanceFromCenterKm: 15.0, rating: 4.4, ratingLabel: "Excellent", reviewCount: 26,
    ratingBreakdown: { cleanliness: 4.5, location: 4.6, service: 4.3 },
    description: "Cliffside cottages overlooking the Tamil Nadu plains from Chellarkovil's viewpoint.",
    amenities: ["Wi-Fi", "Restaurant"], heroImage: IMG.hillsideAlt, galleryImages: [IMG.viewGoldenTerrace],
    reviews: [{ author: "Nandini K.", date: "Jan 2024", text: "The valley view at sunrise from the cottage deck is unreal." }],
    freeCancellationAvailable: true, rooms: [premiumCottage(6000, "Valley view")],
  },
  {
    id: "thekkady-hotel-11", destinationId: "thekkady", name: "Periyar Tiger Trail Homestay", propertyType: "Homestay",
    locationLabel: "Thekkady · 5 km from reserve gate", distanceFromCenterKm: 5.0, rating: 3.8, ratingLabel: "Good", reviewCount: 18,
    ratingBreakdown: { cleanliness: 3.8, location: 3.9, service: 3.8 },
    description: "A budget homestay run by former Tiger Trail guides, with first-hand reserve knowledge on tap.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1300)],
  },
  {
    id: "thekkady-hotel-12", destinationId: "thekkady", name: "Murikkady Spice Resort", propertyType: "Resort",
    locationLabel: "Thekkady · 4 km from center, Murikkady", distanceFromCenterKm: 4.0, rating: 4.6, ratingLabel: "Excellent", reviewCount: 47,
    ratingBreakdown: { cleanliness: 4.6, location: 4.5, service: 4.7 },
    description: "A spice-plantation resort in Murikkady with guided cardamom and clove walks included for every stay.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC", "Parking"], heroImage: IMG.poolCabanaDusk, galleryImages: [IMG.hillCottagesPool, IMG.dining],
    reviews: [{ author: "Sreekala P.", date: "Feb 2024", text: "The plantation walk and the food here were both excellent." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(5000, "Plantation view"), familySuite(7600, "Plantation view")],
  },

  // ---------- Wayanad (expansion) ----------
  {
    id: "wayanad-hotel-05", destinationId: "wayanad", name: "Chembra Peak Resort", propertyType: "Resort",
    locationLabel: "Wayanad · 4 km from Chembra Peak trailhead", distanceFromCenterKm: 4.0, rating: 4.4, ratingLabel: "Excellent", reviewCount: 61,
    ratingBreakdown: { cleanliness: 4.4, location: 4.6, service: 4.3 },
    description: "A trekker-friendly resort at the base of Chembra Peak, with an early-breakfast service for sunrise climbers.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "Parking", "AC"], heroImage: IMG.hillCottagesPool, galleryImages: [IMG.viewGoldenTerrace],
    reviews: [{ author: "Nithin C.", date: "Sep 2023", text: "Perfect base for the Chembra trek — they had breakfast packed for us at 4am." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(4400, "Hill view"), familySuite(6800, "Hill view")],
  },
  {
    id: "wayanad-hotel-06", destinationId: "wayanad", name: "Banasura Lake Homestay", propertyType: "Homestay",
    locationLabel: "Wayanad · 12 km from center, Banasura Sagar", distanceFromCenterKm: 12.0, rating: 4.2, ratingLabel: "Very Good", reviewCount: 27,
    ratingBreakdown: { cleanliness: 4.2, location: 4.4, service: 4.1 },
    description: "A lakeside homestay near India's largest earthen dam, with kayaking arranged on request.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [{ author: "Athira V.", date: "Oct 2023", text: "The lake view at sunrise was stunning, and kayaking was easy to arrange." }],
    freeCancellationAvailable: false, rooms: [standardTwin(1700), familySuite(2800, "Lake view")],
  },
  {
    id: "wayanad-hotel-07", destinationId: "wayanad", name: "Sulthan Bathery Budget Inn", propertyType: "Hotel",
    locationLabel: "Wayanad · Sulthan Bathery town", distanceFromCenterKm: 10.0, rating: 3.5, ratingLabel: "Good", reviewCount: 33,
    ratingBreakdown: { cleanliness: 3.5, location: 3.6, service: 3.4 },
    description: "A simple town hotel in Sulthan Bathery, close to the Jain temple and the Karnataka border crossing.",
    amenities: ["Wi-Fi", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1500)],
  },
  {
    id: "wayanad-hotel-08", destinationId: "wayanad", name: "Edakkal Caves Boutique Resort", propertyType: "Boutique Hotel",
    locationLabel: "Wayanad · 2 km from Edakkal Caves", distanceFromCenterKm: 2.0, rating: 4.5, ratingLabel: "Excellent", reviewCount: 44,
    ratingBreakdown: { cleanliness: 4.5, location: 4.7, service: 4.4 },
    description: "A design-forward boutique resort close to the Edakkal Caves petroglyph site, with rooftop valley views.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC"], heroImage: IMG.hillsideAlt, galleryImages: [IMG.poolCabanaDusk],
    reviews: [{ author: "Jerin P.", date: "Dec 2023", text: "The rooftop view at dusk, right after visiting the caves, was a perfect combo." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(5000, "Valley view"), premiumCottage(7400, "Valley view")],
  },
  {
    id: "wayanad-hotel-09", destinationId: "wayanad", name: "Tholpetty Wildlife Homestay", propertyType: "Homestay",
    locationLabel: "Wayanad · 22 km from center, near Tholpetty range", distanceFromCenterKm: 22.0, rating: 4.1, ratingLabel: "Very Good", reviewCount: 19,
    ratingBreakdown: { cleanliness: 4.1, location: 4.3, service: 4.0 },
    description: "A simple homestay right by the Tholpetty wildlife range entrance, ideal for an early safari.",
    amenities: ["Parking"], heroImage: IMG.forestVilla, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1600), familySuite(2500, "Forest view")],
  },
  {
    id: "wayanad-hotel-10", destinationId: "wayanad", name: "Pookode Lake View Hotel", propertyType: "Hotel",
    locationLabel: "Wayanad · 1.5 km from Pookode Lake", distanceFromCenterKm: 1.5, rating: 4.0, ratingLabel: "Very Good", reviewCount: 51,
    ratingBreakdown: { cleanliness: 4.0, location: 4.3, service: 3.9 },
    description: "A straightforward hotel close to Pookode Lake, convenient for a relaxed Wayanad base.",
    amenities: ["Wi-Fi", "Parking", "Restaurant", "AC"], heroImage: IMG.genericHotel, galleryImages: [IMG.viewGoldenTerrace],
    reviews: [{ author: "Shamna I.", date: "Nov 2023", text: "Good value and an easy walk to the lake." }],
    freeCancellationAvailable: true, rooms: [standardTwin(2200), deluxeDouble(3400, "Lake view")],
  },
  {
    id: "wayanad-hotel-11", destinationId: "wayanad", name: "Kuruva Island Eco Resort", propertyType: "Resort",
    locationLabel: "Wayanad · 15 km from center, near Kuruva Island", distanceFromCenterKm: 15.0, rating: 4.6, ratingLabel: "Excellent", reviewCount: 39,
    ratingBreakdown: { cleanliness: 4.6, location: 4.7, service: 4.5 },
    description: "An eco-resort built from reclaimed wood near the Kuruva Island river islets, bamboo-raft rides included.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "Parking"], heroImage: IMG.forestVilla, galleryImages: [IMG.hillCottagesPool],
    reviews: [{ author: "Vineeth K.", date: "Jan 2024", text: "The bamboo raft ride through the river islets was magical." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(4700, "River view"), familySuite(7100, "River view")],
  },
  {
    id: "wayanad-hotel-12", destinationId: "wayanad", name: "Meenmutty Falls Cottages", propertyType: "Homestay",
    locationLabel: "Wayanad · 8 km from Meenmutty Falls", distanceFromCenterKm: 8.0, rating: 3.9, ratingLabel: "Good", reviewCount: 23,
    ratingBreakdown: { cleanliness: 3.9, location: 4.1, service: 3.8 },
    description: "Budget cottages near the Meenmutty Falls trailhead, simple and close to the trek.",
    amenities: ["Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1400), familySuite(2300, "Forest view")],
  },

  // ---------- Kovalam (expansion) ----------
  {
    id: "kovalam-hotel-05", destinationId: "kovalam", name: "Samudra Beach Resort", propertyType: "Resort",
    locationLabel: "Kovalam · Samudra Beach", distanceFromCenterKm: 1.0, rating: 4.4, ratingLabel: "Excellent", reviewCount: 87,
    ratingBreakdown: { cleanliness: 4.4, location: 4.6, service: 4.3 },
    description: "A resort on the quieter Samudra Beach, a short walk north of the main Lighthouse Beach crowds.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC", "Beachfront"], heroImage: IMG.beachfront, galleryImages: [IMG.poolCabanaDusk, IMG.dining],
    reviews: [{ author: "Dilip S.", date: "Oct 2023", text: "Quieter than the main beach but still an easy walk to the restaurants." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(5400, "Sea view"), familySuite(8200, "Sea view")],
  },
  {
    id: "kovalam-hotel-06", destinationId: "kovalam", name: "Hawah Beach Homestay", propertyType: "Homestay",
    locationLabel: "Kovalam · Hawah Beach", distanceFromCenterKm: 1.4, rating: 4.1, ratingLabel: "Very Good", reviewCount: 31,
    ratingBreakdown: { cleanliness: 4.1, location: 4.2, service: 4.1 },
    description: "A simple family-run homestay a short stroll from Hawah Beach's fishing-village atmosphere.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1700), familySuite(2700, "Street view")],
  },
  {
    id: "kovalam-hotel-07", destinationId: "kovalam", name: "Vizhinjam Fishing Village Inn", propertyType: "Hotel",
    locationLabel: "Kovalam · Vizhinjam", distanceFromCenterKm: 2.5, rating: 3.6, ratingLabel: "Good", reviewCount: 28,
    ratingBreakdown: { cleanliness: 3.6, location: 3.8, service: 3.5 },
    description: "A budget inn near the Vizhinjam fishing harbor, popular with groups wanting fresh-catch seafood nearby.",
    amenities: ["Wi-Fi", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1500)],
  },
  {
    id: "kovalam-hotel-08", destinationId: "kovalam", name: "Ashoka Beach Boutique Hotel", propertyType: "Boutique Hotel",
    locationLabel: "Kovalam · 0.8 km from Lighthouse Beach", distanceFromCenterKm: 0.8, rating: 4.6, ratingLabel: "Excellent", reviewCount: 69,
    ratingBreakdown: { cleanliness: 4.7, location: 4.8, service: 4.5 },
    description: "A small design hotel with a rooftop lounge looking straight out over the lighthouse and the sea.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC"], heroImage: IMG.poolCabanaDusk, galleryImages: [IMG.beachfront, IMG.dining],
    reviews: [{ author: "Rakesh J.", date: "Feb 2024", text: "The rooftop at sunset with the lighthouse lit up is the best view in Kovalam." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(5800, "Sea view"), premiumCottage(8400, "Sea view")],
  },
  {
    id: "kovalam-hotel-09", destinationId: "kovalam", name: "Grove Beach Resort", propertyType: "Resort",
    locationLabel: "Kovalam · 1.6 km from center", distanceFromCenterKm: 1.6, rating: 4.3, ratingLabel: "Very Good", reviewCount: 54,
    ratingBreakdown: { cleanliness: 4.3, location: 4.4, service: 4.2 },
    description: "A palm-grove resort set back from the beach road, with a quieter pool deck than the busier beachfront stays.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "Parking", "AC"], heroImage: IMG.poolDusk2, galleryImages: [IMG.dining],
    reviews: [{ author: "Lekshmi A.", date: "Nov 2023", text: "Felt like a private retreat even though the beach is close by." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(4900, "Garden view"), familySuite(7300, "Garden view")],
  },
  {
    id: "kovalam-hotel-10", destinationId: "kovalam", name: "Vellar Lagoon Homestay", propertyType: "Homestay",
    locationLabel: "Kovalam · 6 km from center, Vellar", distanceFromCenterKm: 6.0, rating: 4.2, ratingLabel: "Very Good", reviewCount: 24,
    ratingBreakdown: { cleanliness: 4.2, location: 4.3, service: 4.1 },
    description: "A lagoon-side homestay near Vellayani Lake, with evening canoe trips for guests.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.backwaterAlt, galleryImages: [],
    reviews: [{ author: "Fathima K.", date: "Dec 2023", text: "A relaxed alternative to the busy beach stays, with a lovely lagoon canoe trip." }],
    freeCancellationAvailable: false, rooms: [standardTwin(1900), familySuite(3000, "Lagoon view")],
  },
  {
    id: "kovalam-hotel-11", destinationId: "kovalam", name: "Kovalam Cliff Heritage Inn", propertyType: "Heritage Stay",
    locationLabel: "Kovalam · 1.0 km from the lighthouse", distanceFromCenterKm: 1.0, rating: 4.4, ratingLabel: "Excellent", reviewCount: 46,
    ratingBreakdown: { cleanliness: 4.5, location: 4.6, service: 4.3 },
    description: "A cliffside heritage property with terraced rooms looking down at the lighthouse rocks.",
    amenities: ["Wi-Fi", "Restaurant", "Parking"], heroImage: IMG.roomHeritage, galleryImages: [IMG.heritageFacade],
    reviews: [{ author: "Gautham R.", date: "Jan 2024", text: "The cliffside terrace is the best spot in Kovalam to watch the waves." }],
    freeCancellationAvailable: true, rooms: [heritageTwin(3800, "Cliff view"), familySuite(5800, "Cliff view")],
  },
  {
    id: "kovalam-hotel-12", destinationId: "kovalam", name: "Chowara Ayurveda Resort", propertyType: "Resort",
    locationLabel: "Kovalam · Chowara beach, 8 km south", distanceFromCenterKm: 8.0, rating: 4.7, ratingLabel: "Excellent", reviewCount: 58,
    ratingBreakdown: { cleanliness: 4.7, location: 4.6, service: 4.8 },
    description: "A premium Ayurvedic wellness resort on Chowara's quiet beach, with treatment packages built into the stay.",
    amenities: ["Pool", "Spa", "Wi-Fi", "Restaurant", "AC", "Beachfront"], heroImage: IMG.beachfront, galleryImages: [IMG.poolCabanaDusk, IMG.dining],
    reviews: [{ author: "Maya V.", date: "Feb 2024", text: "The Ayurvedic program alongside the beach setting was exactly what we needed." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(9800, "Sea view"), luxurySuite(15500, "Sea view")],
  },

  // ---------- Kollam (new district) ----------
  {
    id: "disc-kollam-hotel-01", destinationId: "disc-kollam", name: "Ashtamudi Lake Resort", propertyType: "Resort",
    locationLabel: "Kollam · On Ashtamudi Lake", distanceFromCenterKm: 2.0, rating: 4.3, ratingLabel: "Very Good", reviewCount: 48,
    ratingBreakdown: { cleanliness: 4.3, location: 4.5, service: 4.2 },
    description: "A lakeside resort on Ashtamudi Lake's calmer backwaters, a quieter alternative to Alleppey's houseboat crowds.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC", "Parking"], heroImage: IMG.backwaterHouseboat, galleryImages: [IMG.paddyFieldPool],
    reviews: [{ author: "Biju N.", date: "Oct 2023", text: "Much quieter than Alleppey and just as beautiful." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(4200, "Lake view"), familySuite(6400, "Lake view")],
  },
  {
    id: "disc-kollam-hotel-02", destinationId: "disc-kollam", name: "Kollam Beach Homestay", propertyType: "Homestay",
    locationLabel: "Kollam · Near Kollam Beach", distanceFromCenterKm: 3.0, rating: 3.9, ratingLabel: "Good", reviewCount: 17,
    ratingBreakdown: { cleanliness: 3.9, location: 4.0, service: 3.9 },
    description: "A simple beachside homestay in a quiet cashew-trading neighborhood.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1300), familySuite(2100, "Street view")],
  },
  {
    id: "disc-kollam-hotel-03", destinationId: "disc-kollam", name: "Thangassery Heritage Inn", propertyType: "Heritage Stay",
    locationLabel: "Kollam · Thangassery lighthouse area", distanceFromCenterKm: 4.5, rating: 4.2, ratingLabel: "Very Good", reviewCount: 22,
    ratingBreakdown: { cleanliness: 4.3, location: 4.3, service: 4.1 },
    description: "A colonial-era inn near the Thangassery lighthouse and old Portuguese fort ruins.",
    amenities: ["Wi-Fi", "Restaurant", "Parking"], heroImage: IMG.roomHeritage, galleryImages: [IMG.heritageFacade],
    reviews: [{ author: "Anjali S.", date: "Nov 2023", text: "The lighthouse and fort ruins right nearby made this a memorable stop." }],
    freeCancellationAvailable: true, rooms: [heritageTwin(2800, "Sea view")],
  },
  {
    id: "disc-kollam-hotel-04", destinationId: "disc-kollam", name: "Kollam Town Budget Hotel", propertyType: "Hotel",
    locationLabel: "Kollam · Town center", distanceFromCenterKm: 0.5, rating: 3.4, ratingLabel: "Good", reviewCount: 26,
    ratingBreakdown: { cleanliness: 3.4, location: 3.7, service: 3.3 },
    description: "A basic, affordable town hotel convenient for the boat jetty and railway station.",
    amenities: ["Wi-Fi", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1100)],
  },

  // ---------- Kumarakom (new, Kottayam district) ----------
  {
    id: "disc-kumarakom-hotel-01", destinationId: "disc-kumarakom", name: "Kumarakom Backwater Resort", propertyType: "Resort",
    locationLabel: "Kumarakom · Vembanad Lake shore", distanceFromCenterKm: 1.0, rating: 4.7, ratingLabel: "Excellent", reviewCount: 64,
    ratingBreakdown: { cleanliness: 4.7, location: 4.8, service: 4.6 },
    description: "A premium backwater resort on Vembanad Lake with a private bird-sanctuary boat jetty.",
    amenities: ["Pool", "Spa", "Wi-Fi", "Restaurant", "AC", "Private Jetty"], heroImage: IMG.backwaterHouseboat, galleryImages: [IMG.poolDusk2, IMG.dining],
    reviews: [{ author: "Renu P.", date: "Dec 2023", text: "The bird-sanctuary boat trip straight from the resort jetty was incredible." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(8800, "Lake view"), luxurySuite(13800, "Lake view")],
  },
  {
    id: "disc-kumarakom-hotel-02", destinationId: "disc-kumarakom", name: "Vembanad Bird Sanctuary Homestay", propertyType: "Homestay",
    locationLabel: "Kumarakom · 2 km from Bird Sanctuary", distanceFromCenterKm: 2.0, rating: 4.3, ratingLabel: "Very Good", reviewCount: 29,
    ratingBreakdown: { cleanliness: 4.3, location: 4.5, service: 4.2 },
    description: "A family-run homestay close to the Kumarakom Bird Sanctuary, popular with early-morning birders.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [{ author: "Thomas K.", date: "Jan 2024", text: "Hosts knew exactly when and where to catch the best bird sightings." }],
    freeCancellationAvailable: false, rooms: [standardTwin(1800), familySuite(2900, "Garden view")],
  },
  {
    id: "disc-kumarakom-hotel-03", destinationId: "disc-kumarakom", name: "Kumarakom Houseboat Stay", propertyType: "Boutique Hotel",
    locationLabel: "Kumarakom · Floating on Vembanad Lake", distanceFromCenterKm: 0.0, rating: 4.5, ratingLabel: "Excellent", reviewCount: 41,
    ratingBreakdown: { cleanliness: 4.5, location: 4.6, service: 4.4 },
    description: "An overnight houseboat stay, sold here as a fixed-location boutique listing for travelers who want a single predictable booking.",
    amenities: ["Wi-Fi", "Restaurant", "AC"], heroImage: IMG.backwaterAlt, galleryImages: [IMG.paddyFieldPool],
    reviews: [{ author: "Neethu J.", date: "Feb 2024", text: "Falling asleep to the sound of the lake was unlike any other hotel stay." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(6200, "Lake view")],
  },
  {
    id: "disc-kumarakom-hotel-04", destinationId: "disc-kumarakom", name: "Pathiramanal View Cottages", propertyType: "Resort",
    locationLabel: "Kumarakom · Facing Pathiramanal island", distanceFromCenterKm: 3.0, rating: 4.4, ratingLabel: "Excellent", reviewCount: 33,
    ratingBreakdown: { cleanliness: 4.4, location: 4.5, service: 4.3 },
    description: "Cottages facing the uninhabited Pathiramanal island, with guided boat trips to the island included.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC"], heroImage: IMG.hillCottagesPool, galleryImages: [IMG.poolCabanaDusk],
    reviews: [{ author: "Vipin S.", date: "Nov 2023", text: "The island boat trip included with the stay was a lovely surprise." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(5600, "Island view"), familySuite(8200, "Island view")],
  },
  {
    id: "disc-kumarakom-hotel-05", destinationId: "disc-kumarakom", name: "Kumarakom Village Budget Inn", propertyType: "Hotel",
    locationLabel: "Kumarakom · Village center", distanceFromCenterKm: 1.5, rating: 3.5, ratingLabel: "Good", reviewCount: 15,
    ratingBreakdown: { cleanliness: 3.5, location: 3.6, service: 3.5 },
    description: "A simple village hotel for groups wanting to see Kumarakom without resort pricing.",
    amenities: ["Wi-Fi", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1400)],
  },

  // ---------- Palakkad (new district) ----------
  {
    id: "disc-palakkad-hotel-01", destinationId: "disc-palakkad", name: "Malampuzha Garden Resort", propertyType: "Resort",
    locationLabel: "Palakkad · Near Malampuzha Dam & Garden", distanceFromCenterKm: 2.0, rating: 4.1, ratingLabel: "Very Good", reviewCount: 36,
    ratingBreakdown: { cleanliness: 4.1, location: 4.3, service: 4.0 },
    description: "A garden-facing resort close to the Malampuzha Dam, with a pool overlooking the ornamental gardens.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC", "Parking", "Ayurveda Spa"], heroImage: IMG.hillCottagesPool, galleryImages: [IMG.viewGoldenTerrace],
    reviews: [{ author: "Harikrishnan T.", date: "Oct 2023", text: "The garden and dam view from the pool deck was a nice surprise for a smaller town." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(3600, "Garden view"), familySuite(5400, "Garden view")],
  },
  {
    id: "disc-palakkad-hotel-02", destinationId: "disc-palakkad", name: "Palakkad Fort Heritage Inn", propertyType: "Heritage Stay",
    locationLabel: "Palakkad · 1 km from Palakkad Fort", distanceFromCenterKm: 1.0, rating: 4.2, ratingLabel: "Very Good", reviewCount: 24,
    ratingBreakdown: { cleanliness: 4.2, location: 4.4, service: 4.1 },
    description: "A heritage property near the Tipu Sultan-era Palakkad Fort, built in the traditional Kerala agraharam style.",
    amenities: ["Wi-Fi", "Restaurant", "Parking"], heroImage: IMG.roomHeritage, galleryImages: [IMG.heritageFacade],
    reviews: [{ author: "Sudha R.", date: "Dec 2023", text: "A very different, drier side of Kerala — the fort and the inn were both worth the detour." }],
    freeCancellationAvailable: true, rooms: [heritageTwin(2600, "Courtyard view")],
  },
  {
    id: "disc-palakkad-hotel-03", destinationId: "disc-palakkad", name: "Silent Valley Homestay", propertyType: "Homestay",
    locationLabel: "Palakkad · 18 km from center, near Silent Valley", distanceFromCenterKm: 18.0, rating: 4.3, ratingLabel: "Very Good", reviewCount: 14,
    ratingBreakdown: { cleanliness: 4.3, location: 4.5, service: 4.1 },
    description: "A rainforest-edge homestay near Silent Valley National Park, favored by naturalists and researchers.",
    amenities: ["Parking", "Yoga & Meditation", "Forest Treks"], heroImage: IMG.forestVilla, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1600), familySuite(2500, "Forest view")],
  },
  {
    id: "disc-palakkad-hotel-04", destinationId: "disc-palakkad", name: "Palakkad Town Budget Hotel", propertyType: "Hotel",
    locationLabel: "Palakkad · Town center", distanceFromCenterKm: 0.3, rating: 3.4, ratingLabel: "Good", reviewCount: 30,
    ratingBreakdown: { cleanliness: 3.4, location: 3.6, service: 3.3 },
    description: "A practical town hotel for travelers crossing between Kerala and Tamil Nadu through the Palakkad gap.",
    amenities: ["Wi-Fi", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1200)],
  },

  // ---------- Nilambur (new, Malappuram district) ----------
  {
    id: "disc-nilambur-hotel-01", destinationId: "disc-nilambur", name: "Nilambur Teak Forest Homestay", propertyType: "Homestay",
    locationLabel: "Nilambur · Near the Teak Museum", distanceFromCenterKm: 1.0, rating: 4.1, ratingLabel: "Very Good", reviewCount: 12,
    ratingBreakdown: { cleanliness: 4.1, location: 4.2, service: 4.0 },
    description: "A teak-plantation homestay beside the world's oldest planted teak forest, with forest-department guided walks.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.forestVilla, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1300), familySuite(2100, "Forest view")],
  },
  {
    id: "disc-nilambur-hotel-02", destinationId: "disc-nilambur", name: "Nilambur Town Hotel", propertyType: "Hotel",
    locationLabel: "Nilambur · Town center", distanceFromCenterKm: 0.4, rating: 3.5, ratingLabel: "Good", reviewCount: 16,
    ratingBreakdown: { cleanliness: 3.5, location: 3.6, service: 3.4 },
    description: "A simple town hotel, a practical base for visiting the Teak Museum and nearby Nedumkayam forest.",
    amenities: ["Wi-Fi", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1100)],
  },
  {
    id: "disc-nilambur-hotel-03", destinationId: "disc-nilambur", name: "Adyanpara Falls Resort", propertyType: "Resort",
    locationLabel: "Nilambur · 10 km from center, near Adyanpara Falls", distanceFromCenterKm: 10.0, rating: 4.2, ratingLabel: "Very Good", reviewCount: 19,
    ratingBreakdown: { cleanliness: 4.2, location: 4.4, service: 4.0 },
    description: "A small resort close to the Adyanpara waterfalls, with a pool fed from the same forest stream.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "Parking"], heroImage: IMG.hillCottagesPool, galleryImages: [IMG.dining],
    reviews: [{ author: "Shiji M.", date: "Jan 2024", text: "The waterfall is a short walk away and the pool was a lovely bonus." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(3200, "Forest view"), familySuite(4800, "Forest view")],
  },

  // ---------- Kozhikode (new district) ----------
  {
    id: "disc-kozhikode-hotel-01", destinationId: "disc-kozhikode", name: "Kappad Beach Resort", propertyType: "Resort",
    locationLabel: "Kozhikode · Kappad Beach", distanceFromCenterKm: 14.0, rating: 4.4, ratingLabel: "Excellent", reviewCount: 52,
    ratingBreakdown: { cleanliness: 4.4, location: 4.6, service: 4.3 },
    description: "A beachfront resort at Kappad, where Vasco da Gama first landed in India, with a quiet, historic shoreline.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC", "Beachfront"], heroImage: IMG.beachfront, galleryImages: [IMG.poolCabanaDusk, IMG.dining],
    reviews: [{ author: "Safiya N.", date: "Nov 2023", text: "Such a historic beach, and far quieter than most Kerala beach resorts." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(4600, "Sea view"), familySuite(7000, "Sea view")],
  },
  {
    id: "disc-kozhikode-hotel-02", destinationId: "disc-kozhikode", name: "Kozhikode Beach Heritage Hotel", propertyType: "Heritage Stay",
    locationLabel: "Kozhikode · Beach Road", distanceFromCenterKm: 1.0, rating: 4.3, ratingLabel: "Very Good", reviewCount: 61,
    ratingBreakdown: { cleanliness: 4.3, location: 4.5, service: 4.2 },
    description: "A restored Malabar-style townhouse facing Kozhikode Beach, known for its on-site Malabar cuisine kitchen.",
    amenities: ["Wi-Fi", "Restaurant", "Parking", "AC"], heroImage: IMG.roomHeritage, galleryImages: [IMG.heritageFacade, IMG.dining],
    reviews: [{ author: "Ayesha K.", date: "Dec 2023", text: "The Malabar biryani at breakfast alone was worth the stay." }],
    freeCancellationAvailable: true, rooms: [heritageTwin(3200, "Sea view"), familySuite(4800, "Sea view")],
  },
  {
    id: "disc-kozhikode-hotel-03", destinationId: "disc-kozhikode", name: "Mananchira Boutique Stay", propertyType: "Boutique Hotel",
    locationLabel: "Kozhikode · Near Mananchira Square", distanceFromCenterKm: 0.5, rating: 4.4, ratingLabel: "Excellent", reviewCount: 38,
    ratingBreakdown: { cleanliness: 4.5, location: 4.6, service: 4.3 },
    description: "A small design hotel beside Mananchira Square, in the heart of Kozhikode's old-town bazaars.",
    amenities: ["Wi-Fi", "Restaurant", "AC"], heroImage: IMG.genericHotel, galleryImages: [IMG.dining],
    reviews: [{ author: "Jaseela M.", date: "Jan 2024", text: "Loved being able to walk to the bazaars and the halwa shops right from the hotel." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(3800, "City view")],
  },
  {
    id: "disc-kozhikode-hotel-04", destinationId: "disc-kozhikode", name: "Kozhikode Town Budget Inn", propertyType: "Hotel",
    locationLabel: "Kozhikode · Town center", distanceFromCenterKm: 0.8, rating: 3.6, ratingLabel: "Good", reviewCount: 44,
    ratingBreakdown: { cleanliness: 3.6, location: 3.9, service: 3.5 },
    description: "A simple, affordable hotel in central Kozhikode, close to the railway station.",
    amenities: ["Wi-Fi", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1500), familySuite(2400, "Street view")],
  },
  {
    id: "disc-kozhikode-hotel-05", destinationId: "disc-kozhikode", name: "Beypore Port Homestay", propertyType: "Homestay",
    locationLabel: "Kozhikode · Beypore", distanceFromCenterKm: 10.0, rating: 4.0, ratingLabel: "Very Good", reviewCount: 21,
    ratingBreakdown: { cleanliness: 4.0, location: 4.1, service: 4.0 },
    description: "A homestay near the historic Beypore port, known for its centuries-old wooden Uru shipbuilding yard.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [{ author: "Rameez A.", date: "Feb 2024", text: "Watching the Uru shipbuilders at work nearby was fascinating." }],
    freeCancellationAvailable: false, rooms: [standardTwin(1600), familySuite(2600, "Port view")],
  },

  // ---------- Kannur (new district) ----------
  {
    id: "disc-kannur-hotel-01", destinationId: "disc-kannur", name: "Muzhappilangad Beach Resort", propertyType: "Resort",
    locationLabel: "Kannur · Muzhappilangad drive-in beach", distanceFromCenterKm: 15.0, rating: 4.5, ratingLabel: "Excellent", reviewCount: 43,
    ratingBreakdown: { cleanliness: 4.5, location: 4.7, service: 4.4 },
    description: "A resort by India's only drive-in beach, with beach-driving packages arranged for guests.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC", "Beachfront"], heroImage: IMG.beachfront, galleryImages: [IMG.poolCabanaDusk],
    reviews: [{ author: "Sanal V.", date: "Oct 2023", text: "Driving along the beach at sunset was a one-of-a-kind experience." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(4400, "Sea view"), familySuite(6700, "Sea view")],
  },
  {
    id: "disc-kannur-hotel-02", destinationId: "disc-kannur", name: "St. Angelo Fort Heritage Inn", propertyType: "Heritage Stay",
    locationLabel: "Kannur · 1 km from St. Angelo Fort", distanceFromCenterKm: 1.0, rating: 4.2, ratingLabel: "Very Good", reviewCount: 29,
    ratingBreakdown: { cleanliness: 4.2, location: 4.4, service: 4.1 },
    description: "A heritage inn near the Portuguese-built St. Angelo Fort, overlooking the Arabian Sea coastline.",
    amenities: ["Wi-Fi", "Restaurant", "Parking"], heroImage: IMG.roomHeritage, galleryImages: [IMG.heritageFacade],
    reviews: [{ author: "Preetha B.", date: "Nov 2023", text: "The fort views at sunset were spectacular, right from the inn's terrace." }],
    freeCancellationAvailable: true, rooms: [heritageTwin(2900, "Sea view")],
  },
  {
    id: "disc-kannur-hotel-03", destinationId: "disc-kannur", name: "Kannur Handloom Homestay", propertyType: "Homestay",
    locationLabel: "Kannur · Near a weaving village", distanceFromCenterKm: 6.0, rating: 4.1, ratingLabel: "Very Good", reviewCount: 17,
    ratingBreakdown: { cleanliness: 4.1, location: 4.0, service: 4.2 },
    description: "A homestay beside a traditional handloom weaving village, with weaving demonstrations arranged for guests.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1500), familySuite(2400, "Village view")],
  },
  {
    id: "disc-kannur-hotel-04", destinationId: "disc-kannur", name: "Kannur Town Budget Hotel", propertyType: "Hotel",
    locationLabel: "Kannur · Town center", distanceFromCenterKm: 0.6, rating: 3.5, ratingLabel: "Good", reviewCount: 25,
    ratingBreakdown: { cleanliness: 3.5, location: 3.7, service: 3.4 },
    description: "A simple town hotel close to Kannur railway station, for travelers continuing north along the Malabar coast.",
    amenities: ["Wi-Fi", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1300)],
  },

  // ---------- Bekal (new, Kasaragod district) ----------
  {
    id: "disc-bekal-hotel-01", destinationId: "disc-bekal", name: "Bekal Fort Beach Resort", propertyType: "Resort",
    locationLabel: "Bekal · Facing Bekal Fort", distanceFromCenterKm: 1.0, rating: 4.7, ratingLabel: "Excellent", reviewCount: 57,
    ratingBreakdown: { cleanliness: 4.7, location: 4.9, service: 4.6 },
    description: "A premium golf-and-beach resort with villas facing Kerala's largest fort rising out of the sea.",
    amenities: ["Pool", "Spa", "Wi-Fi", "Restaurant", "AC", "Beachfront"], heroImage: IMG.beachfront, galleryImages: [IMG.poolCabanaDusk, IMG.dining],
    reviews: [{ author: "Sameer H.", date: "Dec 2023", text: "The fort view from our villa pool deck was unreal — best stay of our north Kerala trip." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(9200, "Fort view"), luxurySuite(14500, "Fort view")],
  },
  {
    id: "disc-bekal-hotel-02", destinationId: "disc-bekal", name: "Kappil Beach Homestay", propertyType: "Homestay",
    locationLabel: "Bekal · Kappil Beach", distanceFromCenterKm: 3.0, rating: 4.0, ratingLabel: "Very Good", reviewCount: 18,
    ratingBreakdown: { cleanliness: 4.0, location: 4.2, service: 3.9 },
    description: "A simple homestay by the quieter Kappil Beach backwater-meets-sea point.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1400), familySuite(2300, "Sea view")],
  },
  {
    id: "disc-bekal-hotel-03", destinationId: "disc-bekal", name: "Bekal Heritage Villa", propertyType: "Heritage Stay",
    locationLabel: "Bekal · 2 km from the fort", distanceFromCenterKm: 2.0, rating: 4.3, ratingLabel: "Very Good", reviewCount: 22,
    ratingBreakdown: { cleanliness: 4.3, location: 4.4, service: 4.2 },
    description: "A restored Malabar villa close to the fort, run by a family with generations of local history to share.",
    amenities: ["Wi-Fi", "Restaurant", "Parking"], heroImage: IMG.roomHeritage, galleryImages: [IMG.heritageFacade],
    reviews: [{ author: "Lathika P.", date: "Jan 2024", text: "Our host's stories about the fort and the area made the stay memorable." }],
    freeCancellationAvailable: true, rooms: [heritageTwin(3000, "Garden view")],
  },
  {
    id: "disc-bekal-hotel-04", destinationId: "disc-bekal", name: "Bekal Town Budget Inn", propertyType: "Hotel",
    locationLabel: "Bekal · Town center", distanceFromCenterKm: 0.5, rating: 3.4, ratingLabel: "Good", reviewCount: 14,
    ratingBreakdown: { cleanliness: 3.4, location: 3.6, service: 3.3 },
    description: "A basic budget inn for travelers visiting the fort without resort-level spending.",
    amenities: ["Wi-Fi", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1100)],
  },
  {
    id: "disc-bekal-hotel-05", destinationId: "disc-bekal", name: "Nileshwar Backwater Resort", propertyType: "Resort",
    locationLabel: "Bekal · Nileshwar backwaters, 8 km away", distanceFromCenterKm: 8.0, rating: 4.4, ratingLabel: "Excellent", reviewCount: 31,
    ratingBreakdown: { cleanliness: 4.4, location: 4.5, service: 4.3 },
    description: "A backwater resort on the Nileshwar canal network, with houseboat day-trips arranged for guests.",
    amenities: ["Pool", "Wi-Fi", "Restaurant", "AC"], heroImage: IMG.backwaterAlt, galleryImages: [IMG.paddyFieldPool],
    reviews: [{ author: "Rahna T.", date: "Feb 2024", text: "A lovely, little-visited backwater stretch with a great day-trip houseboat." }],
    freeCancellationAvailable: true, rooms: [deluxeDouble(4800, "Backwater view"), familySuite(7200, "Backwater view")],
  },

  // ---------- Sabarimala (expansion) ----------
  {
    id: "sabarimala-hotel-03", destinationId: "sabarimala", name: "Nilakkal Base Camp Lodge (Demo)", propertyType: "Homestay",
    locationLabel: "Sabarimala · Nilakkal base camp", distanceFromCenterKm: 20.0, rating: 3.7, ratingLabel: "Good", reviewCount: 39,
    ratingBreakdown: { cleanliness: 3.7, location: 4.0, service: 3.6 },
    description: "Demo catalog entry — basic shared lodging at the Nilakkal base camp, before the forest road to Pamba.",
    amenities: ["Group Seating", "Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1000), familySuite(1800, "Forest view")],
  },
  {
    id: "sabarimala-hotel-04", destinationId: "sabarimala", name: "Pamba Dam Pilgrim Rest House (Demo)", propertyType: "Homestay",
    locationLabel: "Sabarimala · Near Pamba Dam", distanceFromCenterKm: 5.0, rating: 3.6, ratingLabel: "Good", reviewCount: 28,
    ratingBreakdown: { cleanliness: 3.6, location: 3.8, service: 3.5 },
    description: "Demo catalog entry — a simple rest house near Pamba Dam for pilgrims before the final trek.",
    amenities: ["Basic Bedding"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(900)],
  },
  {
    id: "sabarimala-hotel-05", destinationId: "sabarimala", name: "Sabarimala Trust Guest Rooms (Demo)", propertyType: "Homestay",
    locationLabel: "Sabarimala · Near Sannidhanam", distanceFromCenterKm: 0.8, rating: 3.8, ratingLabel: "Good", reviewCount: 51,
    ratingBreakdown: { cleanliness: 3.8, location: 4.1, service: 3.7 },
    description: "Demo catalog entry — trust-managed guest rooms close to the Sannidhanam, booked well in advance during season.",
    amenities: ["Group Seating"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1100), familySuite(1900, "Hillside")],
  },

  // ---------- Guruvayur (expansion) ----------
  {
    id: "guruvayur-hotel-03", destinationId: "guruvayur", name: "Guruvayur Devaswom Guest House (Demo)", propertyType: "Homestay",
    locationLabel: "Guruvayur · 0.3 km from temple", distanceFromCenterKm: 0.3, rating: 4.0, ratingLabel: "Very Good", reviewCount: 88,
    ratingBreakdown: { cleanliness: 4.0, location: 4.5, service: 3.9 },
    description: "Demo catalog entry — temple-trust guest house rooms, simple and extremely close to the sanctum.",
    amenities: ["Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1200), familySuite(2000, "Temple-adjacent")],
  },
  {
    id: "guruvayur-hotel-04", destinationId: "guruvayur", name: "Punnathur Kotta Budget Lodge (Demo)", propertyType: "Hotel",
    locationLabel: "Guruvayur · Near Punnathur Kotta elephant sanctuary", distanceFromCenterKm: 3.0, rating: 3.7, ratingLabel: "Good", reviewCount: 34,
    ratingBreakdown: { cleanliness: 3.7, location: 3.8, service: 3.6 },
    description: "Demo catalog entry — a budget lodge near the elephant sanctuary, popular with families visiting the temple.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1300)],
  },
  {
    id: "guruvayur-hotel-05", destinationId: "guruvayur", name: "Guruvayur Temple View Inn (Demo)", propertyType: "Heritage Stay",
    locationLabel: "Guruvayur · 0.5 km from temple", distanceFromCenterKm: 0.5, rating: 4.2, ratingLabel: "Very Good", reviewCount: 57,
    ratingBreakdown: { cleanliness: 4.2, location: 4.5, service: 4.1 },
    description: "Demo catalog entry — a traditional-style inn with rooms overlooking the temple gopuram.",
    amenities: ["Wi-Fi", "Restaurant", "Parking"], heroImage: IMG.roomHeritage, galleryImages: [IMG.heritageFacade],
    reviews: [{ author: "Geetha V.", date: "Jan 2024", text: "Waking up to the temple bells right outside our window was special." }],
    freeCancellationAvailable: true, rooms: [heritageTwin(2400, "Temple view")],
  },

  // ---------- Erumeli (expansion) ----------
  {
    id: "erumeli-hotel-02", destinationId: "erumeli", name: "Erumeli Forest Checkpost Lodge (Demo)", propertyType: "Homestay",
    locationLabel: "Erumeli · Near forest checkpost", distanceFromCenterKm: 1.5, rating: 3.7, ratingLabel: "Good", reviewCount: 22,
    ratingBreakdown: { cleanliness: 3.7, location: 3.9, service: 3.6 },
    description: "Demo catalog entry — simple lodging near the forest checkpost for groups continuing the trek.",
    amenities: ["Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1000)],
  },
  {
    id: "erumeli-hotel-03", destinationId: "erumeli", name: "Kanamala Pilgrim Rest House (Demo)", propertyType: "Homestay",
    locationLabel: "Erumeli · Kanamala", distanceFromCenterKm: 3.0, rating: 3.6, ratingLabel: "Good", reviewCount: 16,
    ratingBreakdown: { cleanliness: 3.6, location: 3.7, service: 3.5 },
    description: "Demo catalog entry — very basic shared pilgrim lodging at Kanamala.",
    amenities: ["Group Seating"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(900)],
  },

  // ---------- Chottanikkara (expansion) ----------
  {
    id: "chottanikkara-hotel-02", destinationId: "chottanikkara", name: "Chottanikkara Temple Road Lodge (Demo)", propertyType: "Homestay",
    locationLabel: "Chottanikkara · Temple Road", distanceFromCenterKm: 0.8, rating: 3.9, ratingLabel: "Good", reviewCount: 31,
    ratingBreakdown: { cleanliness: 3.9, location: 4.1, service: 3.8 },
    description: "Demo catalog entry — a simple lodge along the main temple road, a short walk from the shrine.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1200)],
  },
  {
    id: "chottanikkara-hotel-03", destinationId: "chottanikkara", name: "Chottanikkara Pilgrim Guest Rooms (Demo)", propertyType: "Hotel",
    locationLabel: "Chottanikkara · 1.2 km from temple", distanceFromCenterKm: 1.2, rating: 3.8, ratingLabel: "Good", reviewCount: 24,
    ratingBreakdown: { cleanliness: 3.8, location: 3.9, service: 3.7 },
    description: "Demo catalog entry — a modest hotel for pilgrim groups, slightly further from the temple than the in-town homestays.",
    amenities: ["Wi-Fi", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1100), familySuite(1900, "Street view")],
  },

  // ---------- Ambalapuzha (expansion) ----------
  {
    id: "ambalapuzha-hotel-02", destinationId: "ambalapuzha", name: "Ambalapuzha Palpayasam Guesthouse (Demo)", propertyType: "Homestay",
    locationLabel: "Ambalapuzha · 0.6 km from temple", distanceFromCenterKm: 0.6, rating: 4.0, ratingLabel: "Very Good", reviewCount: 37,
    ratingBreakdown: { cleanliness: 4.0, location: 4.3, service: 3.9 },
    description: "Demo catalog entry — a family guesthouse near the temple famous for its Palpayasam offering.",
    amenities: ["Wi-Fi", "Parking"], heroImage: IMG.genericHotel, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1300), familySuite(2100, "Garden view")],
  },
  {
    id: "ambalapuzha-hotel-03", destinationId: "ambalapuzha", name: "Ambalapuzha Canal View Lodge (Demo)", propertyType: "Hotel",
    locationLabel: "Ambalapuzha · Canal-side, 1 km from temple", distanceFromCenterKm: 1.0, rating: 3.8, ratingLabel: "Good", reviewCount: 20,
    ratingBreakdown: { cleanliness: 3.8, location: 4.0, service: 3.7 },
    description: "Demo catalog entry — a simple canal-side lodge, convenient for both the temple and onward travel toward Alleppey.",
    amenities: ["Wi-Fi", "Hot Water"], heroImage: IMG.budgetRoom, galleryImages: [],
    reviews: [], freeCancellationAvailable: false, rooms: [standardTwin(1200)],
  },
  ...moreHotels(),
];

// ---------- Six more destinations (lib/more-places.ts) ----------
function moreHotels(): Hotel[] {
  const image: Record<PlaceImage, string> = { beach: IMG.beachfront, hill: IMG.hillCottagesPool, forest: IMG.forestVilla, heritage: IMG.heritageFacade, town: IMG.genericHotel, lake: IMG.backwaterHouseboat, pool: IMG.poolDusk2 };
  const kind: Record<StayKind, PropertyType> = { Resort: "Resort", Hotel: "Hotel", Homestay: "Homestay", Heritage: "Heritage Stay" };
  return MORE_PLACES.flatMap((place) =>
    place.stays.map((stay, i): Hotel => {
      const family = familyRoomPrice(stay);
      const rooms =
        stay.kind === "Heritage"
          ? [heritageTwin(stay.price, stay.view), familySuite(family, stay.view)]
          : stay.tier === "premium"
            ? [deluxeDouble(stay.price, stay.view), luxurySuite(family, stay.view)]
            : stay.tier === "mid"
              ? [deluxeDouble(stay.price, stay.view), familySuite(family, stay.view)]
              : [standardTwin(stay.price), familySuite(family, stay.view)];
      return {
        id: `${place.id}-hotel-${String(i + 1).padStart(2, "0")}`,
        destinationId: place.id,
        name: stay.name,
        propertyType: kind[stay.kind],
        locationLabel: `${place.name} · ${stay.area}`,
        distanceFromCenterKm: stay.km,
        rating: stay.rating,
        ratingLabel: stay.rating >= 4.5 ? "Excellent" : stay.rating >= 4 ? "Very Good" : "Good",
        reviewCount: stay.reviews,
        ratingBreakdown: { cleanliness: stay.rating, location: Math.min(5, Math.round((stay.rating + 0.1) * 10) / 10), service: Math.max(3, Math.round((stay.rating - 0.1) * 10) / 10) },
        description: stay.description,
        amenities: [
          ...(stay.tier === "premium" ? ["Pool", "Wi-Fi", "Restaurant", "AC", "Parking", "Room Service"] : stay.tier === "mid" ? ["Wi-Fi", "Restaurant", "AC", "Parking"] : ["Wi-Fi", "Parking", "Hot Water"]),
          ...(stay.extras ?? []),
        ],
        heroImage: image[stay.image],
        galleryImages: [IMG.roomCozyKing],
        reviews: [],
        freeCancellationAvailable: stay.tier !== "budget",
        rooms,
      };
    })
  );
}

export function getHotelsForDestination(destinationId: string) {
  return HOTELS.filter((h) => h.destinationId === destinationId);
}

/** A sample listing, or one the planner loaded from the backend this session. */
export function getHotel(id: string) {
  return HOTELS.find((h) => h.id === id) ?? findBackendListing("hotel", id);
}

export function getRoomType(hotel: Hotel, roomId: string) {
  return hotel.rooms.find((r) => r.id === roomId);
}
