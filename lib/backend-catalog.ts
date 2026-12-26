"use client";

/**
 * Trip planner listings from the backend.
 *
 * With demo mode off and an organizer signed in to the backend, the hotel,
 * restaurant and activity lists come from GET /search/listings, the
 * verified listings in the backend database, instead of the sample
 * catalogs in lib/mock-*-catalog.ts. Each backend listing is turned into
 * the shape the planner already uses, so filters, theme matching and the
 * booking steps work the same; lib/backend-listing-cache.ts lets the
 * detail pages find them again by id.
 *
 * Demo mode, a demo session, or a backend that can't be reached keeps the
 * sample catalogs, and the page says which one it is showing.
 */
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { rememberBackendListings, type BackendListingKind } from "@/lib/backend-listing-cache";
import { backendPlacesFor, type BackendPlace } from "@/lib/backend-places";
import { DEMO_MODE } from "@/lib/demo-backend";
import { getDestinationsSummary } from "@/lib/listing-draft";
import type { Activity, ActivityCategory } from "@/lib/mock-activity-catalog";
import type { Hotel, PropertyType, RoomType } from "@/lib/mock-hotel-catalog";
import type { MealType, MenuCategory, PriceTier, Restaurant } from "@/lib/mock-restaurant-catalog";

// ─── What GET /search/listings returns (the fields used here) ───────────

type Coordinates = { lat: number; lng: number } | null;

interface BackendListingBase {
  id: string;
  title: string;
  description: string | null;
  displayPrice: number;
  location: { city: string | null; district: string | null; state: string | null };
  images?: string[];
  coordinates?: Coordinates;
  locationName?: string | null;
  amenityTags?: string[];
  cuisine?: string | null;
  mealTypes?: string[];
  highlights?: string[];
  pricingType?: string | null;
  operator?: { businessName: string | null };
  cancellationPolicy?: unknown;
}

interface BackendHotel extends BackendListingBase {
  type: "HOTEL";
  hotelDetails: {
    propertyType?: string;
    starRating: number | null;
    amenities: string[];
    roomTypes: {
      id: string;
      roomTypeName: string;
      capacity: number;
      ac: boolean;
      basePricePerNight: number;
      roomImages?: unknown;
      mealPlanType?: string | null;
    }[];
  };
}

interface BackendRestaurant extends BackendListingBase {
  type: "RESTAURANT";
  restaurantDetails: {
    seatingCapacity: number;
    airConditioned: boolean;
    vegOnly: boolean;
    diningType: string;
    schoolGroupReady: boolean;
    menu?: {
      name: string;
      items: { id: string; itemName: string; description: string | null; price: number; isVeg: boolean; imageUrl: string | null }[];
    }[];
  };
}

interface BackendActivity extends BackendListingBase {
  type: "ACTIVITY";
  activityDetails: {
    activityType: string;
    durationMinutes: number;
    difficultyLevel: string | null;
    maxParticipants: number | null;
    includes: unknown;
    excludes: unknown;
    locationName: string | null;
    availabilityHours?: string | null;
    itinerary?: unknown;
  };
}

type SearchResponse<T> = { data: T[]; meta: { totalInDb: number; hasMore: boolean } };

// ─── Turning backend listings into planner listings ─────────────────────

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80";

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/** "Munnar · 2.4 km from center" → 2.4 */
function distanceFrom(label: string | null | undefined) {
  const m = label?.match(/([\d.]+)\s*km/i);
  return m ? Number(m[1]) : 1;
}

function areaLabel(l: BackendListingBase) {
  return l.locationName ?? [l.location.city, l.location.district].filter(Boolean).join(", ");
}

const PROPERTY_TYPES: PropertyType[] = ["Resort", "Heritage Stay", "Homestay", "Boutique Hotel", "Hotel"];

export function toPlannerHotel(l: BackendHotel, destinationId: string): Hotel | null {
  const d = l.hotelDetails;
  if (!d?.roomTypes?.length) return null;
  const images = l.images?.length ? l.images : [FALLBACK_IMAGE];
  const stars = d.starRating ?? 3;
  const rating = Math.min(9.4, 7.4 + stars * 0.4);
  const rooms: RoomType[] = d.roomTypes.map((r) => ({
    id: r.id,
    name: r.roomTypeName,
    sleeps: r.capacity,
    beds: r.capacity >= 3 ? "1 double + 1 single" : r.capacity === 2 ? "1 double bed" : "1 single bed",
    breakfastIncluded: !!r.mealPlanType && r.mealPlanType !== "EP",
    cancellation: "free",
    amenities: [r.ac ? "AC" : "Non-AC"],
    pricePerNight: r.basePricePerNight,
    imageUrl: strings(r.roomImages)[0] ?? images[0],
  }));
  return {
    id: l.id,
    destinationId,
    name: l.title,
    propertyType: PROPERTY_TYPES.find((t) => t === d.propertyType) ?? "Hotel",
    locationLabel: areaLabel(l),
    distanceFromCenterKm: distanceFrom(l.locationName),
    rating: Math.round(rating * 10) / 10,
    ratingLabel: rating >= 9 ? "Exceptional" : rating >= 8.5 ? "Excellent" : rating >= 8 ? "Very good" : "Good",
    reviewCount: 0,
    ratingBreakdown: { cleanliness: rating, location: rating, service: rating },
    description: l.description ?? "",
    amenities: l.amenityTags?.length ? l.amenityTags : d.amenities,
    heroImage: images[0],
    galleryImages: images.slice(1),
    reviews: [],
    freeCancellationAvailable: true,
    rooms,
  };
}

function priceTierFor(prices: number[]): PriceTier {
  if (prices.length === 0) return "₹₹";
  const sorted = [...prices].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return median < 200 ? "₹" : median < 450 ? "₹₹" : "₹₹₹";
}

const MEAL_TYPES: MealType[] = ["breakfast", "lunch", "dinner"];

export function toPlannerRestaurant(l: BackendRestaurant, destinationId: string): Restaurant | null {
  const d = l.restaurantDetails;
  if (!d) return null;
  const images = l.images?.length ? l.images : [FALLBACK_IMAGE];
  const menu: MenuCategory[] = (d.menu ?? []).map((c, i) => ({
    id: `${l.id}-menu-${i}`,
    name: c.name,
    items: c.items.map((it) => ({
      id: it.id,
      name: it.itemName,
      description: it.description ?? "",
      price: it.price,
      diet: it.isVeg ? "veg" : "non-veg",
      ...(it.imageUrl ? { imageUrl: it.imageUrl } : {}),
    })),
  }));
  const mealTypes = (l.mealTypes ?? []).filter((m): m is MealType => (MEAL_TYPES as string[]).includes(m));
  return {
    id: l.id,
    destinationId,
    name: l.title,
    cuisine: l.cuisine ?? d.diningType,
    dietType: d.vegOnly ? "veg" : "veg-and-non-veg",
    priceTier: priceTierFor(menu.flatMap((c) => c.items.map((i) => i.price))),
    rating: 4.3,
    reviewCount: 0,
    capacity: d.seatingCapacity,
    locationLabel: areaLabel(l),
    distanceFromCenterKm: distanceFrom(l.locationName),
    amenities: [d.airConditioned ? "AC" : "", d.schoolGroupReady ? "Group Seating" : ""].filter(Boolean),
    mealTypes: mealTypes.length ? mealTypes : MEAL_TYPES,
    description: l.description ?? "",
    heroImage: images[0],
    galleryImages: images.slice(1),
    menu,
  };
}

const ACTIVITY_CATEGORIES: ActivityCategory[] = ["Adventure", "Nature", "Tours", "Culture", "Outdoor"];
const DIFFICULTIES = ["Easy", "Moderate", "Challenging"] as const;

export function toPlannerActivity(l: BackendActivity, destinationId: string): Activity | null {
  const d = l.activityDetails;
  if (!d) return null;
  const images = l.images?.length ? l.images : [FALLBACK_IMAGE];
  const itinerary = Array.isArray(d.itinerary) ? (d.itinerary as { step?: unknown }[]) : [];
  const firstStep = typeof itinerary[0]?.step === "string" ? itinerary[0].step : "";
  const difficulty = DIFFICULTIES.find((x) => x.toLowerCase() === d.difficultyLevel?.toLowerCase());
  return {
    id: l.id,
    destinationId,
    name: l.title,
    category: ACTIVITY_CATEGORIES.find((c) => c === d.activityType) ?? "Tours",
    heroImage: images[0],
    galleryImages: images.slice(1),
    rating: 4.5,
    reviewCount: 0,
    durationHours: Math.round((d.durationMinutes / 60) * 10) / 10,
    capacity: d.maxParticipants ?? 30,
    // The search returns the per-person price; a per-group activity is
    // stored with its group price split per person.
    pricingType: "per_person",
    unitPrice: l.displayPrice,
    location: d.locationName ?? areaLabel(l),
    lat: l.coordinates?.lat ?? 0,
    lng: l.coordinates?.lng ?? 0,
    description: l.description ?? "",
    highlights: l.highlights ?? [],
    included: strings(d.includes),
    excluded: strings(d.excludes),
    meetingPoint: firstStep.replace(/^Meet at\s+/i, "") || (d.locationName ?? areaLabel(l)),
    timesAvailable: (d.availabilityHours ?? "").split(",").map((t) => t.trim()).filter((t) => /^\d{1,2}:\d{2}$/.test(t)),
    ...(difficulty ? { difficulty } : {}),
    cancellationPolicy: "Free cancellation up to 24 hours before the start time.",
  };
}

// ─── Loading them ───────────────────────────────────────────────────────

const SEARCH_TYPE = { hotel: "HOTEL", restaurant: "RESTAURANT", activity: "ACTIVITY" } as const;

type PlannerItem<K extends BackendListingKind> = K extends "hotel" ? Hotel : K extends "restaurant" ? Restaurant : Activity;

function toPlanner<K extends BackendListingKind>(kind: K, raw: unknown, destinationId: string): PlannerItem<K> | null {
  if (kind === "hotel") return toPlannerHotel(raw as BackendHotel, destinationId) as PlannerItem<K> | null;
  if (kind === "restaurant") return toPlannerRestaurant(raw as BackendRestaurant, destinationId) as PlannerItem<K> | null;
  return toPlannerActivity(raw as BackendActivity, destinationId) as PlannerItem<K> | null;
}

export type ListingSource =
  /** Sample catalog: demo mode, or nobody signed in to the backend. */
  | "sample"
  /** Still asking the backend. */
  | "loading"
  /** The backend's listings. */
  | "backend"
  /** The backend couldn't be reached; the sample catalog is shown. */
  | "backend-failed";

/**
 * The listings for one stop of the trip: from the backend when this is a
 * backend session, else `sample` (the mock catalog's list).
 */
export function usePlannerListings<K extends BackendListingKind>(
  kind: K,
  destinationId: string,
  sample: PlannerItem<K>[]
): {
  items: PlannerItem<K>[];
  source: ListingSource;
  /** The town they come from, when the stop itself has none. */
  nearby?: BackendPlace;
} {
  const { status, isDemoSession, authedFetch } = useAuth();
  const useBackend = !DEMO_MODE && status === "authenticated" && !isDemoSession;
  const [loaded, setLoaded] = useState<{ key: string; items: PlannerItem<K>[] | null; nearby?: BackendPlace } | null>(null);
  const key = `${kind}:${destinationId}`;

  useEffect(() => {
    // No id yet: the page is still reading which stop it is for.
    if (!useBackend || !destinationId) return;
    let cancelled = false;
    const stop = getDestinationsSummary()?.stops.find((x) => x.id === destinationId);
    const load = async () => {
      // The stop's own town first, then the nearest one with any listings.
      for (const place of backendPlacesFor(destinationId, stop)) {
        const pages = await Promise.all(
          place.searchNames.map((city) =>
            authedFetch<SearchResponse<unknown>>(
              `/search/listings?type=${SEARCH_TYPE[kind]}&city=${encodeURIComponent(city)}&limit=50`
            )
          )
        );
        const seen = new Set<string>();
        const items = pages
          .flatMap((p) => p.data)
          .map((raw) => toPlanner(kind, raw, destinationId))
          .filter((x): x is PlannerItem<K> => {
            if (!x || seen.has(x.id)) return false;
            seen.add(x.id);
            return true;
          });
        if (items.length > 0) return { items, nearby: place.distanceKm > 0 ? place : undefined };
        if (cancelled) break;
      }
      return { items: [], nearby: undefined };
    };
    load()
      .then(({ items, nearby }) => {
        if (cancelled) return;
        rememberBackendListings(kind, items as never);
        setLoaded({ key, items, nearby });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ key, items: null });
      });
    return () => {
      cancelled = true;
    };
  }, [useBackend, kind, destinationId, key, authedFetch]);

  if (!useBackend) return { items: sample, source: status === "loading" && !DEMO_MODE ? "loading" : "sample" };
  if (!loaded || loaded.key !== key) return { items: [], source: "loading" };
  if (!loaded.items) return { items: sample, source: "backend-failed" };
  return { items: loaded.items, source: "backend", nearby: loaded.nearby };
}
