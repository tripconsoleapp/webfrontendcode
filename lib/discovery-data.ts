/**
 * Discovery Engine — demonstration mock dataset.
 *
 * Deliberately kept separate from every Discovery UI component so it can
 * later be swapped for real backend API responses without touching any
 * component. Nothing here is live or verified data — every distance,
 * duration, and cost below is a hand-picked, realistic-looking
 * demonstration value, never a computed or invented "precise" figure.
 *
 * Where a destination also exists in lib/kerala-locations.ts's fixed
 * catalog, this file reuses the exact same id (e.g. "munnar") so adding it
 * through Discovery is indistinguishable from adding it through the
 * existing search/catalog flow — no parallel identity for the same place.
 * Destinations beyond that fixed 6-entry catalog use a "disc-" id, exactly
 * like any other freely-geocoded custom destination this app already
 * supports (see lib/destination-api.ts's catalog-matching fallback).
 *
 * Data-architecture note: the richer model definitions (DataStatus,
 * RecommendationMeta, DetourCalculationMethod) live in lib/discovery/types.ts;
 * the geographic math lives in lib/discovery/geo.ts; the improved
 * recommendation scoring lives in lib/discovery/recommendation.ts; the
 * OSRM-backed route intelligence lives in lib/discovery/route-intelligence.ts;
 * and the repository-style service functions UI code should prefer going
 * forward live in lib/discovery/service.ts. This file stays the single
 * source of truth for the actual mock records and the original exported
 * function names, so no existing import anywhere in the app breaks.
 */

import type { DataStatus, DetourCalculationMethod, RecommendationMeta } from "./discovery/types";
import { crossTrackDistanceKm, haversineDistanceKm, isValidCoordinate, type GeoPoint } from "./discovery/geo";
import { scoreDestination } from "./discovery/recommendation";

export type DiscoveryCategory =
  | "nature"
  | "adventure"
  | "beaches"
  | "culture"
  | "food"
  | "pilgrimage"
  | "wildlife"
  | "heritage";

export const DISCOVERY_CATEGORIES: { id: DiscoveryCategory; label: string }[] = [
  { id: "nature", label: "Nature" },
  { id: "adventure", label: "Adventure" },
  { id: "beaches", label: "Beaches" },
  { id: "culture", label: "Culture" },
  { id: "food", label: "Food" },
  { id: "pilgrimage", label: "Pilgrimage" },
  { id: "wildlife", label: "Wildlife" },
  { id: "heritage", label: "Heritage" },
];

export type TravelStyle = "relaxed" | "adventurous" | "cultural";

export const TRAVEL_STYLES: { id: TravelStyle; label: string }[] = [
  { id: "relaxed", label: "Relaxed" },
  { id: "adventurous", label: "Adventurous" },
  { id: "cultural", label: "Cultural" },
];

export type CompanionType = "solo" | "couple" | "family" | "friends";

export const COMPANION_TYPES: { id: CompanionType; label: string }[] = [
  { id: "solo", label: "Solo" },
  { id: "couple", label: "Couple" },
  { id: "family", label: "Family" },
  { id: "friends", label: "Friends" },
];

/*
 * Place photos below show the kind of scenery a place has (tea hills,
 * backwaters, beach, forest, waterfall), not always the exact spot. Never
 * use a photo of a recognisable landmark somewhere else.
 */

export interface DiscoveryDestination {
  id: string;
  name: string;
  district: string;
  lat: number;
  lng: number;
  image: string;
  description: string;
  categories: DiscoveryCategory[];
  attractions: string[];
  recommendedDays: number;
  /** Indicative per-day budget in INR, per person — demonstration only. */
  budgetPerDayINR: [number, number];
  bestTimeToVisit: string;
  /** Whether `lat`/`lng` have been cross-checked against a named outside
   *  source (see lib/discovery/types.ts's DataStatus for the full meaning
   *  of each value) — never "verified" by default, only where actually
   *  checked this session. */
  verificationStatus: DataStatus;
  travelStyles: TravelStyle[];
  companionFit: CompanionType[];
  /** Town/village within `district`, when meaningfully distinct from the
   *  destination's own name — optional, left undefined rather than guessed. */
  locality?: string;
  /** Short citation for where `lat`/`lng` (and, loosely, `description`) were
   *  checked against — e.g. "Wikipedia: Sabarimala Temple". Required
   *  reading before trusting `verificationStatus: "verified"` or
   *  "needs-review": see that record's own note on what was actually
   *  cross-checked and what, if anything, disagreed. */
  dataSource?: string;
  /** ISO date (YYYY-MM-DD) this record's coordinates were last checked
   *  against `dataSource` — absent for records never explicitly
   *  re-verified since being authored. */
  lastVerifiedDate?: string;
}

export interface NearbyPlace {
  id: string;
  parentDestinationId: string;
  name: string;
  image: string;
  category: string;
  description: string;
  highlights: string[];
  whyVisit: string;
  /** Indicative straight-line distance from the destination — demonstration only. */
  distanceFromDestinationKm: number;
  recommendedDuration: string;
  bestTimeToVisit: string;
  indicativeCost: string;
  lat: number;
  lng: number;
  verificationStatus: DataStatus;
  /** Structured fields, "where available" per the data-model spec — left
   *  undefined rather than guessed when genuinely not known. */
  openingInfo?: string;
  entryFeeINR?: number;
  accessibilityInfo?: string;
  relatedPlaceIds: string[];
  /** See the matching field on `DiscoveryDestination` — same meaning here. */
  locality?: string;
  dataSource?: string;
  lastVerifiedDate?: string;
}

export interface RouteHighwayStop {
  id: string;
  name: string;
  image: string;
  category: string;
  description: string;
  lat: number;
  lng: number;
  /** The two destination/catalog ids this stop sits between — informational only. */
  betweenIds: [string, string];
  /** Indicative detour off the main highway — demonstration only, not a live routing result. */
  detourKm: number;
  detourMinutes: number;
  recommendedDuration: string;
  calculationMethod: DetourCalculationMethod;
  confidence: "calculated" | "indicative" | "unavailable";
}

// ---------------------------------------------------------------------
// Destination Discovery
// ---------------------------------------------------------------------

export const DISCOVERY_DESTINATIONS: DiscoveryDestination[] = [
  {
    id: "munnar",
    name: "Munnar",
    district: "Idukki, Kerala",
    lat: 10.0889,
    lng: 77.0595,
    image: "https://images.unsplash.com/photo-1658051161493-1d311c4c7b4d?auto=format&fit=crop&w=1200&q=80",
    description:
      "Rolling tea-carpeted hills, cool highland air, and some of Kerala's most photographed viewpoints.",
    categories: ["nature", "adventure"],
    attractions: ["Tea gardens", "Eravikulam National Park", "Mattupetty Dam", "Top Station"],
    recommendedDays: 3,
    budgetPerDayINR: [2000, 4000],
    bestTimeToVisit: "September to March",
    verificationStatus: "verified",
    travelStyles: ["relaxed", "adventurous"],
    companionFit: ["couple", "family", "friends"],
  },
  {
    id: "thekkady",
    name: "Thekkady",
    district: "Idukki, Kerala",
    lat: 9.6047,
    lng: 77.1683,
    image: "https://images.unsplash.com/photo-1747801712919-27e9ba27b479?auto=format&fit=crop&w=1200&q=80",
    description:
      "Gateway to Periyar Tiger Reserve — spice plantations, a lake safari, and dense forest trails.",
    categories: ["wildlife", "nature"],
    attractions: ["Periyar Wildlife Sanctuary", "Spice plantations", "Boat safari", "Bamboo rafting"],
    recommendedDays: 2,
    budgetPerDayINR: [1800, 3500],
    bestTimeToVisit: "October to April",
    verificationStatus: "needs-review",
    travelStyles: ["relaxed", "cultural"],
    companionFit: ["family", "couple"],
  },
  {
    id: "alleppey",
    name: "Alleppey",
    district: "Alappuzha, Kerala",
    lat: 9.4981,
    lng: 76.3388,
    image: "https://images.unsplash.com/photo-1593693411515-c20261bcad6e?auto=format&fit=crop&w=1200&q=80",
    description:
      "The Venice of the East — a quiet houseboat cruise through endless backwaters and paddy villages.",
    categories: ["nature", "culture"],
    attractions: ["Houseboat cruise", "Backwater villages", "Marari Beach", "Punnamada Lake"],
    recommendedDays: 2,
    budgetPerDayINR: [3000, 6000],
    bestTimeToVisit: "November to February",
    verificationStatus: "verified",
    travelStyles: ["relaxed"],
    companionFit: ["couple", "family"],
  },
  {
    id: "wayanad",
    name: "Wayanad",
    district: "Wayanad, Kerala",
    lat: 11.6854,
    lng: 76.132,
    image: "https://images.unsplash.com/photo-1711192702535-eac61a78ecb0?auto=format&fit=crop&w=1200&q=80",
    description:
      "Misty forests, waterfalls, and trekking trails through Kerala's wildest, least-crowded district.",
    categories: ["nature", "adventure", "wildlife"],
    attractions: ["Chembra Peak", "Edakkal Caves", "Soochipara Falls", "Wayanad Wildlife Sanctuary"],
    recommendedDays: 3,
    budgetPerDayINR: [1500, 3000],
    bestTimeToVisit: "October to May",
    verificationStatus: "verified",
    travelStyles: ["adventurous"],
    companionFit: ["friends", "family"],
  },
  {
    id: "kovalam",
    name: "Kovalam",
    district: "Thiruvananthapuram, Kerala",
    lat: 8.4004,
    lng: 76.9784,
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=80",
    description: "Crescent beaches, a lighthouse on the headland, and an easy, laid-back coastal pace.",
    categories: ["beaches", "culture"],
    attractions: ["Lighthouse Beach", "Vizhinjam Lighthouse", "Ayurveda resorts", "Samudra Beach"],
    recommendedDays: 2,
    budgetPerDayINR: [2000, 4000],
    bestTimeToVisit: "November to March",
    verificationStatus: "verified",
    travelStyles: ["relaxed"],
    companionFit: ["couple", "friends", "family"],
  },
  {
    id: "kochi",
    name: "Kochi",
    district: "Ernakulam, Kerala",
    lat: 9.9312,
    lng: 76.2673,
    image: "https://images.unsplash.com/photo-1590123732197-e7079d2ceb89?auto=format&fit=crop&w=1200&q=80",
    description:
      "A port city layered with Portuguese, Dutch, and British history, Chinese fishing nets, and Fort Kochi cafes.",
    categories: ["heritage", "culture", "food"],
    attractions: ["Fort Kochi", "Chinese fishing nets", "Mattancherry Palace", "Jew Town"],
    recommendedDays: 1,
    budgetPerDayINR: [1500, 3000],
    bestTimeToVisit: "October to March",
    verificationStatus: "verified",
    travelStyles: ["cultural"],
    companionFit: ["solo", "couple", "family", "friends"],
  },
  {
    id: "disc-varkala",
    name: "Varkala",
    district: "Thiruvananthapuram, Kerala",
    lat: 8.7379,
    lng: 76.7163,
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
    description: "Red laterite cliffs dropping straight to the Arabian Sea, lined with cafes and yoga shalas.",
    categories: ["beaches", "nature"],
    attractions: ["Varkala Cliff", "Papanasam Beach", "Janardanaswamy Temple", "Sivagiri Mutt"],
    recommendedDays: 2,
    budgetPerDayINR: [1800, 3500],
    bestTimeToVisit: "November to February",
    verificationStatus: "verified",
    travelStyles: ["relaxed", "adventurous"],
    companionFit: ["solo", "couple", "friends"],
  },
  {
    id: "disc-kumarakom",
    name: "Kumarakom",
    district: "Kottayam, Kerala",
    lat: 9.6177,
    lng: 76.4303,
    image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1200&q=80",
    description: "A quieter backwater escape on Vembanad Lake, built around a bird sanctuary and slow mornings.",
    categories: ["nature", "wildlife"],
    attractions: ["Kumarakom Bird Sanctuary", "Vembanad Lake", "Backwater resorts", "Pathiramanal island"],
    recommendedDays: 2,
    budgetPerDayINR: [2500, 5000],
    bestTimeToVisit: "November to February",
    verificationStatus: "verified",
    travelStyles: ["relaxed"],
    companionFit: ["couple", "family"],
  },
  {
    id: "disc-bekal",
    name: "Bekal",
    district: "Kasaragod, Kerala",
    lat: 12.3914,
    lng: 75.0329,
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
    description: "Kerala's largest fort rises straight out of the sea on a quiet, far-north coastline.",
    categories: ["beaches", "heritage"],
    attractions: ["Bekal Fort", "Bekal Beach", "Kappil Beach", "Anandashram"],
    recommendedDays: 2,
    budgetPerDayINR: [1500, 3000],
    bestTimeToVisit: "October to March",
    verificationStatus: "verified",
    travelStyles: ["relaxed", "cultural"],
    companionFit: ["family", "couple"],
  },
  {
    id: "disc-vagamon",
    name: "Vagamon",
    district: "Idukki, Kerala",
    lat: 9.6885,
    lng: 76.9025,
    image: "https://images.unsplash.com/photo-1585640036119-ce2bf9c502d8?auto=format&fit=crop&w=1200&q=80",
    description: "Meadows, pine forests, and paragliding on a high plateau most tour buses still skip.",
    categories: ["nature", "adventure"],
    attractions: ["Vagamon Meadows", "Pine Forest", "Paragliding point", "Thangal Hill"],
    recommendedDays: 2,
    budgetPerDayINR: [1500, 3000],
    bestTimeToVisit: "September to May",
    verificationStatus: "verified",
    travelStyles: ["adventurous", "relaxed"],
    companionFit: ["friends", "couple"],
  },
  {
    id: "disc-athirappilly",
    name: "Athirappilly",
    district: "Thrissur, Kerala",
    lat: 10.2851,
    lng: 76.5686,
    image: "https://images.unsplash.com/photo-1609666790939-01d31de28fba?auto=format&fit=crop&w=1200&q=80",
    description: "Kerala's biggest waterfall, roaring at the edge of the Sholayar forest range.",
    categories: ["nature", "adventure"],
    attractions: ["Athirappilly Falls", "Vazhachal Falls", "Sholayar forest", "Charpa Falls"],
    recommendedDays: 1,
    budgetPerDayINR: [1000, 2000],
    bestTimeToVisit: "June to January",
    verificationStatus: "verified",
    travelStyles: ["adventurous"],
    companionFit: ["friends", "family"],
  },
  {
    id: "disc-thrissur",
    name: "Thrissur",
    district: "Thrissur, Kerala",
    lat: 10.5276,
    lng: 76.2144,
    image: "https://images.unsplash.com/photo-1704365159747-1f7b8913044f?auto=format&fit=crop&w=1200&q=80",
    description: "Kerala's cultural capital — temple festivals, classical art forms, and a famously vibrant old town.",
    categories: ["heritage", "culture", "food", "pilgrimage"],
    attractions: ["Vadakkunnathan Temple", "Thrissur Pooram grounds", "Guruvayur Temple", "Punnathur Kotta"],
    recommendedDays: 1,
    budgetPerDayINR: [1200, 2500],
    bestTimeToVisit: "December to February",
    verificationStatus: "verified",
    travelStyles: ["cultural"],
    companionFit: ["family", "solo"],
  },
  // --- Kerala-wide coverage expansion (added this session) ---------------
  // One destination per district that previously had zero Discovery
  // entries, each cross-checked against a named outside source rather than
  // estimated. See this session's Discovery data-coverage audit for the
  // full per-district reasoning.
  {
    id: "disc-kollam",
    name: "Kollam",
    district: "Kollam, Kerala",
    lat: 8.8851,
    lng: 76.5914,
    image: "https://images.unsplash.com/photo-1593693411515-c20261bcad6e?auto=format&fit=crop&w=1200&q=80",
    description:
      "A quieter backwater gateway on Ashtamudi Lake, with a working cashew and coir trade history rather than Alleppey's tourist crowds.",
    categories: ["nature"],
    attractions: ["Ashtamudi Lake"],
    recommendedDays: 1,
    budgetPerDayINR: [1200, 2500],
    bestTimeToVisit: "November to February",
    verificationStatus: "needs-review",
    travelStyles: ["relaxed"],
    companionFit: ["couple", "family"],
    dataSource: "Wikipedia: Kollam — city infobox coordinates (mirrors of the article disagree by up to ~1km; the live en.wikipedia.org infobox value was used)",
    lastVerifiedDate: "2026-12-06",
  },
  {
    id: "disc-pathanamthitta",
    name: "Pathanamthitta",
    district: "Pathanamthitta, Kerala",
    lat: 9.2648,
    lng: 76.787,
    image: "https://images.unsplash.com/photo-1747801712919-27e9ba27b479?auto=format&fit=crop&w=1200&q=80",
    description:
      "A forested, hilly district known chiefly as the base for the Sabarimala pilgrimage, with the Achankovil and Pamba rivers running through it.",
    categories: ["pilgrimage", "nature"],
    attractions: ["Sabarimala"],
    recommendedDays: 1,
    budgetPerDayINR: [1200, 2500],
    bestTimeToVisit: "October to March (outside the Sabarimala pilgrimage season's crowds)",
    verificationStatus: "verified",
    travelStyles: ["cultural"],
    companionFit: ["family", "solo"],
    dataSource: "Wikipedia: Pathanamthitta (town) infobox coordinates",
    lastVerifiedDate: "2026-12-06",
  },
  {
    id: "disc-palakkad",
    name: "Palakkad",
    district: "Palakkad, Kerala",
    lat: 10.775,
    lng: 76.6511,
    image: "https://images.unsplash.com/photo-1711192702535-eac61a78ecb0?auto=format&fit=crop&w=1200&q=80",
    description:
      "A gap-in-the-Ghats district between Kerala and Tamil Nadu, drier and more agrarian than the coast, built around Palakkad Fort and the Malampuzha dam.",
    categories: ["nature", "heritage"],
    attractions: ["Malampuzha Dam & Garden"],
    recommendedDays: 1,
    budgetPerDayINR: [1200, 2500],
    bestTimeToVisit: "November to February",
    verificationStatus: "verified",
    travelStyles: ["relaxed", "cultural"],
    companionFit: ["family", "friends"],
    dataSource: "Wikipedia: Palakkad (city) infobox coordinates",
    lastVerifiedDate: "2026-12-06",
  },
  {
    id: "disc-nilambur",
    name: "Nilambur",
    district: "Malappuram, Kerala",
    locality: "Nilambur",
    lat: 11.27694,
    lng: 76.22583,
    image: "https://images.unsplash.com/photo-1747801712919-27e9ba27b479?auto=format&fit=crop&w=1200&q=80",
    description:
      "A forested teak-growing town on Malappuram's eastern edge, home to the world's oldest planted teak plantation and the forest department's teak museum.",
    categories: ["nature", "heritage"],
    attractions: ["Teak Museum, Nilambur"],
    recommendedDays: 1,
    budgetPerDayINR: [1000, 2000],
    bestTimeToVisit: "October to March",
    verificationStatus: "verified",
    travelStyles: ["cultural", "relaxed"],
    companionFit: ["family", "friends", "solo"],
    dataSource: "Wikipedia: Nilambur (town) infobox coordinates",
    lastVerifiedDate: "2026-12-06",
  },
  {
    id: "disc-kozhikode",
    name: "Kozhikode",
    district: "Kozhikode, Kerala",
    lat: 11.2588,
    lng: 75.7804,
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=80",
    description:
      "The historic Malabar port city where Vasco da Gama first landed in India, now known for its beaches, old-town bazaars, and Malabar cuisine.",
    categories: ["beaches", "heritage", "food"],
    attractions: ["Kappad Beach"],
    recommendedDays: 1,
    budgetPerDayINR: [1200, 2500],
    bestTimeToVisit: "October to March",
    verificationStatus: "verified",
    travelStyles: ["relaxed", "cultural"],
    companionFit: ["couple", "family", "friends"],
    dataSource: "Wikipedia: Kozhikode (city) infobox coordinates",
    lastVerifiedDate: "2026-12-06",
  },
  {
    id: "disc-kannur",
    name: "Kannur",
    district: "Kannur, Kerala",
    lat: 11.8745,
    lng: 75.3704,
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=80",
    description:
      "A northern Malabar coastal district of forts, beaches, and handloom weaving towns, quieter and far less touristed than Kerala's southern circuit.",
    categories: ["heritage", "beaches"],
    attractions: ["St. Angelo Fort"],
    recommendedDays: 1,
    budgetPerDayINR: [1200, 2500],
    bestTimeToVisit: "October to March",
    verificationStatus: "needs-review",
    travelStyles: ["relaxed", "cultural"],
    companionFit: ["couple", "family", "friends"],
    dataSource: "Wikipedia: Kannur (city) infobox coordinates (the district-page infobox gives a ~700m-different point for the same city — the city-article's own value was used)",
    lastVerifiedDate: "2026-12-06",
  },
];

export function getDiscoveryDestinationById(id: string) {
  return DISCOVERY_DESTINATIONS.find((d) => d.id === id);
}

/** Full destination catalog — the function UI code should call instead of
 *  importing `DISCOVERY_DESTINATIONS` directly (Phase 6: UI should not
 *  access raw mock arrays). */
export function getAllDestinations(): DiscoveryDestination[] {
  return DISCOVERY_DESTINATIONS;
}

export interface DestinationDiscoveryFilters {
  startLocationName?: string;
  /** Coordinates for the traveler's starting point, when known — enables a
   *  genuine "close to your starting location" ranking factor instead of
   *  leaving it unused. Optional: filtering/ranking still works fully
   *  without it, just without that one factor. */
  startLocationCoords?: GeoPoint;
  days?: number;
  budgetPerDay?: number;
  companions?: CompanionType;
  interests: DiscoveryCategory[];
  travelStyle?: TravelStyle;
}

export interface ScoredDestination {
  destination: DiscoveryDestination;
  score: number;
  matchReasons: string[];
  /** Named breakdown behind `score`/`matchReasons` — every reason traces to
   *  one of these fields, never an opaque number. See
   *  lib/discovery/recommendation.ts. */
  meta: RecommendationMeta;
}

function categoryLabel(category: string): string {
  return DISCOVERY_CATEGORIES.find((c) => c.id === category)?.label ?? category;
}

/** Scores every destination against the selected filters — never a fixed,
 *  decorative list. A destination with no selected filters applied at all
 *  still returns every destination (all factors at 0, so original array
 *  order is preserved by the stable sort below), but each additional filter
 *  narrows/reorders the results. This is a transparent, rule-based scorer
 *  (see lib/discovery/recommendation.ts) — not an AI or ML ranking. */
export function recommendDestinations(filters: DestinationDiscoveryFilters): ScoredDestination[] {
  const results = DISCOVERY_DESTINATIONS.map((destination) => {
    const meta = scoreDestination(destination, {
      interests: filters.interests,
      categoryLabel,
      days: filters.days,
      budgetPerDay: filters.budgetPerDay,
      companions: filters.companions,
      travelStyle: filters.travelStyle,
      startLocation: filters.startLocationCoords,
    });
    return { destination, score: meta.rankingScore, matchReasons: meta.reasons, meta };
  });

  return results.sort((a, b) => b.score - a.score);
}

// ---------------------------------------------------------------------
// Discovery landing — curated rails
//
// The landing page renders these through accessor functions rather than
// filtering DISCOVERY_DESTINATIONS/NEARBY_PLACES directly, so a future
// backend-backed version can replace just these functions (e.g. with a
// "curated collections" API call) without touching the landing UI.
// ---------------------------------------------------------------------

export type CuratedItem =
  | { kind: "destination"; data: DiscoveryDestination }
  | { kind: "nearby"; data: NearbyPlace };

export function getPopularDestinations(): DiscoveryDestination[] {
  return DISCOVERY_DESTINATIONS.filter((d) => !d.id.startsWith("disc-"));
}

export function getHiddenGemDestinations(): DiscoveryDestination[] {
  return DISCOVERY_DESTINATIONS.filter((d) => d.id.startsWith("disc-"));
}

export function getNatureAndAdventureDestinations(): DiscoveryDestination[] {
  return DISCOVERY_DESTINATIONS.filter((d) => d.categories.includes("nature") || d.categories.includes("adventure"));
}

export function getHeritageAndCultureDestinations(): DiscoveryDestination[] {
  return DISCOVERY_DESTINATIONS.filter((d) => d.categories.includes("heritage") || d.categories.includes("culture"));
}

export function getLocalExperiences(): CuratedItem[] {
  return NEARBY_PLACES.filter((p) => ["culture", "activity", "plantation"].includes(p.category)).map((data) => ({
    kind: "nearby" as const,
    data,
  }));
}

export function getFoodDiscoveryItems(): CuratedItem[] {
  const places: CuratedItem[] = NEARBY_PLACES.filter((p) => p.category === "food").map((data) => ({
    kind: "nearby" as const,
    data,
  }));
  const destinations: CuratedItem[] = DISCOVERY_DESTINATIONS.filter((d) => d.categories.includes("food")).map(
    (data) => ({ kind: "destination" as const, data })
  );
  return [...places, ...destinations];
}

// ---------------------------------------------------------------------
// Nearby Discovery
// ---------------------------------------------------------------------

export const NEARBY_PLACES: NearbyPlace[] = [
  // Munnar
  {
    id: "nearby-eravikulam",
    parentDestinationId: "munnar",
    name: "Eravikulam National Park",
    image: "https://images.unsplash.com/photo-1711192702535-eac61a78ecb0?auto=format&fit=crop&w=1000&q=80",
    category: "wildlife",
    description: "Rolling shola-grassland home to the endangered Nilgiri Tahr, with a gentle rolling-hill trail.",
    highlights: ["Nilgiri Tahr sightings", "Rajamalai viewpoint trail", "Shola grassland scenery"],
    whyVisit: "The easiest wildlife-watching walk in Munnar, with sightings close to guaranteed.",
    distanceFromDestinationKm: 13,
    recommendedDuration: "2-3 hours",
    bestTimeToVisit: "Early morning, Sept-March",
    indicativeCost: "₹125 entry (indicative)",
    lat: 10.1699,
    lng: 77.0414,
    relatedPlaceIds: ["nearby-topstation", "nearby-mattupetty"],
    verificationStatus: "verified",
  },
  {
    id: "nearby-mattupetty",
    parentDestinationId: "munnar",
    name: "Mattupetty Dam",
    image: "https://images.unsplash.com/photo-1658051161493-1d311c4c7b4d?auto=format&fit=crop&w=1000&q=80",
    category: "viewpoint",
    description: "A misty reservoir ringed by tea estates and pine groves, with boating on calm mornings.",
    highlights: ["Boat rides", "Tea-estate backdrop", "Echo Point nearby"],
    whyVisit: "Postcard Munnar scenery with an easy, short detour off the main road.",
    distanceFromDestinationKm: 16,
    recommendedDuration: "1-2 hours",
    bestTimeToVisit: "Morning",
    indicativeCost: "₹40 boating (indicative)",
    lat: 10.1012,
    lng: 77.1281,
    relatedPlaceIds: ["nearby-topstation", "nearby-echopoint"],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-topstation",
    parentDestinationId: "munnar",
    name: "Top Station",
    image: "https://images.unsplash.com/photo-1676776292724-9ae4990e1590?auto=format&fit=crop&w=1000&q=80",
    category: "viewpoint",
    description: "Kerala's highest vantage point on the Tamil Nadu border, overlooking the Western Ghats.",
    highlights: ["Sunrise views", "Western Ghats panorama", "Neelakurinji bloom site"],
    whyVisit: "The single best wide-angle view in the Munnar hills.",
    distanceFromDestinationKm: 32,
    recommendedDuration: "1-2 hours",
    bestTimeToVisit: "Early morning",
    indicativeCost: "Free (indicative)",
    lat: 10.1513,
    lng: 77.2131,
    relatedPlaceIds: ["nearby-mattupetty", "nearby-echopoint"],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-echopoint",
    parentDestinationId: "munnar",
    name: "Echo Point",
    image: "https://images.unsplash.com/photo-1711192702535-eac61a78ecb0?auto=format&fit=crop&w=1000&q=80",
    category: "viewpoint",
    description: "A lakeside clearing where a shout genuinely echoes back across the hills — a favorite family stop.",
    highlights: ["Echo effect", "Lakeside walk", "Photo stop"],
    whyVisit: "A quick, crowd-pleasing stop that works well with younger travelers.",
    distanceFromDestinationKm: 15,
    recommendedDuration: "30-45 minutes",
    bestTimeToVisit: "Afternoon",
    indicativeCost: "₹20 entry (indicative)",
    lat: 10.0975,
    lng: 77.1104,
    relatedPlaceIds: ["nearby-mattupetty"],
    verificationStatus: "unverified",
  },
  // Thekkady
  {
    id: "nearby-periyarlake",
    parentDestinationId: "thekkady",
    name: "Periyar Lake Boat Safari",
    image: "https://images.unsplash.com/photo-1747801712919-27e9ba27b479?auto=format&fit=crop&w=1000&q=80",
    category: "wildlife",
    description: "A slow boat cruise through the reserve's core, past elephant herds and water birds at the shoreline.",
    highlights: ["Elephant sightings", "Bison and sambar deer", "Forest-edge photography"],
    whyVisit: "The signature Thekkady experience, best at first or last boat of the day.",
    distanceFromDestinationKm: 4,
    recommendedDuration: "2 hours",
    bestTimeToVisit: "Early morning or late afternoon",
    indicativeCost: "₹200-400 (indicative)",
    lat: 9.4631,
    lng: 77.1534,
    relatedPlaceIds: ["nearby-spicevillage", "nearby-chellarkovil"],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-spicevillage",
    parentDestinationId: "thekkady",
    name: "Spice Plantation Trail",
    image: "https://images.unsplash.com/photo-1747801712919-27e9ba27b479?auto=format&fit=crop&w=1000&q=80",
    category: "plantation",
    description: "Guided walks through cardamom, pepper, and clove gardens that supply Kerala's spice trade.",
    highlights: ["Cardamom and pepper vines", "Spice-garden tasting stop", "Local farming insight"],
    whyVisit: "A hands-on sense of why this region is called the Spice Capital of Kerala.",
    distanceFromDestinationKm: 3,
    recommendedDuration: "1.5 hours",
    bestTimeToVisit: "Morning",
    indicativeCost: "₹150 guided walk (indicative)",
    lat: 9.5951,
    lng: 77.1601,
    relatedPlaceIds: ["nearby-periyarlake"],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-chellarkovil",
    parentDestinationId: "thekkady",
    name: "Chellarkovil Viewpoint",
    image: "https://images.unsplash.com/photo-1676776292724-9ae4990e1590?auto=format&fit=crop&w=1000&q=80",
    category: "viewpoint",
    description: "A cliff-edge lookout over the Tamil Nadu plains, popular with travelers chasing a sunset.",
    highlights: ["Valley sunset views", "Cliffside photography", "Quiet, less-visited spot"],
    whyVisit: "A dramatic sunset detour most itineraries miss entirely.",
    distanceFromDestinationKm: 18,
    recommendedDuration: "1 hour",
    bestTimeToVisit: "Sunset",
    indicativeCost: "Free (indicative)",
    lat: 9.5103,
    lng: 77.2277,
    relatedPlaceIds: ["nearby-periyarlake"],
    verificationStatus: "unverified",
  },
  // Alleppey
  {
    id: "nearby-houseboat",
    parentDestinationId: "alleppey",
    name: "Backwater Houseboat Cruise",
    image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=80",
    category: "activity",
    description: "An overnight or day cruise on a traditional kettuvallam through coconut-lined canals.",
    highlights: ["Traditional kettuvallam boat", "Village canal views", "On-board Kerala meals"],
    whyVisit: "The single most iconic Kerala experience, and Alleppey's main reason to visit.",
    distanceFromDestinationKm: 2,
    recommendedDuration: "Half-day to overnight",
    bestTimeToVisit: "November to February",
    indicativeCost: "₹8,000-15,000 overnight (indicative)",
    lat: 9.4909,
    lng: 76.3302,
    relatedPlaceIds: ["nearby-pathiramanal", "nearby-mararibeach"],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-pathiramanal",
    parentDestinationId: "alleppey",
    name: "Pathiramanal Island",
    image: "https://images.unsplash.com/photo-1704365159747-1f7b8913044f?auto=format&fit=crop&w=1000&q=80",
    category: "nature",
    description: "A small migratory-bird island reachable only by boat, at the heart of Vembanad Lake.",
    highlights: ["Migratory bird watching", "Boat-only access", "Lake island walk"],
    whyVisit: "A quiet nature detour that pairs naturally with the houseboat cruise.",
    distanceFromDestinationKm: 14,
    recommendedDuration: "2 hours",
    bestTimeToVisit: "Winter mornings",
    indicativeCost: "₹300 boat (indicative)",
    lat: 9.5951,
    lng: 76.4228,
    relatedPlaceIds: ["nearby-houseboat"],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-mararibeach",
    parentDestinationId: "alleppey",
    name: "Marari Beach",
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1000&q=80",
    category: "beaches",
    description: "A quiet fishing-village beach, less crowded than the main Alleppey waterfront.",
    highlights: ["Fishing-village atmosphere", "Quiet coastline", "Sunset walks"],
    whyVisit: "A relaxed beach half-day that breaks up a backwater-heavy itinerary.",
    distanceFromDestinationKm: 11,
    recommendedDuration: "2-3 hours",
    bestTimeToVisit: "Late afternoon",
    indicativeCost: "Free (indicative)",
    lat: 9.5959,
    lng: 76.2906,
    relatedPlaceIds: ["nearby-houseboat"],
    verificationStatus: "unverified",
  },
  // Wayanad
  {
    id: "nearby-chembra",
    parentDestinationId: "wayanad",
    name: "Chembra Peak Trek",
    image: "https://images.unsplash.com/photo-1711192702535-eac61a78ecb0?auto=format&fit=crop&w=1000&q=80",
    category: "trek",
    description: "Wayanad's tallest peak, famous for its heart-shaped lake roughly halfway up the trail.",
    highlights: ["Heart-shaped lake", "Full-day trek", "Panoramic summit views"],
    whyVisit: "The benchmark trek for anyone visiting Wayanad for adventure.",
    distanceFromDestinationKm: 10,
    recommendedDuration: "Full day",
    bestTimeToVisit: "October to May",
    indicativeCost: "₹600 trekking permit (indicative)",
    lat: 11.5167,
    lng: 76.1167,
    relatedPlaceIds: ["nearby-soochipara", "nearby-edakkal"],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-soochipara",
    parentDestinationId: "wayanad",
    name: "Soochipara Falls",
    image: "https://images.unsplash.com/photo-1609666790939-01d31de28fba?auto=format&fit=crop&w=1000&q=80",
    category: "waterfall",
    description: "A three-tiered waterfall with a short forest walk and a natural swimming pool at the base.",
    highlights: ["Swimming pool at the base", "Short forest trail", "Zip-lining nearby"],
    whyVisit: "One of the few Wayanad waterfalls where swimming is actually allowed.",
    distanceFromDestinationKm: 23,
    recommendedDuration: "2 hours",
    bestTimeToVisit: "Monsoon to winter",
    indicativeCost: "₹50 entry (indicative)",
    lat: 11.5394,
    lng: 76.0956,
    relatedPlaceIds: ["nearby-chembra"],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-edakkal",
    parentDestinationId: "wayanad",
    name: "Edakkal Caves",
    image: "https://images.unsplash.com/photo-1585640036119-ce2bf9c502d8?auto=format&fit=crop&w=1000&q=80",
    category: "heritage",
    description: "A rock shelter with Neolithic-era petroglyphs, reached via a steep but short rock climb.",
    highlights: ["Stone-age petroglyphs", "Rock-climb approach", "Hilltop views"],
    whyVisit: "A genuinely rare prehistoric-art site, not just a viewpoint.",
    distanceFromDestinationKm: 25,
    recommendedDuration: "1.5 hours",
    bestTimeToVisit: "Morning",
    indicativeCost: "₹40 entry (indicative)",
    lat: 11.6247,
    lng: 76.2358,
    relatedPlaceIds: ["nearby-chembra", "nearby-banasura"],
    verificationStatus: "verified",
  },
  {
    id: "nearby-banasura",
    parentDestinationId: "wayanad",
    name: "Banasura Sagar Dam",
    image: "https://images.unsplash.com/photo-1585640036119-ce2bf9c502d8?auto=format&fit=crop&w=1000&q=80",
    category: "viewpoint",
    description: "India's largest earthen dam, with boating and island-dotted reservoir views.",
    highlights: ["Boating", "Earthen dam viewpoint", "Island views"],
    whyVisit: "A relaxed half-day stop that balances out Wayanad's trekking-heavy itinerary.",
    distanceFromDestinationKm: 21,
    recommendedDuration: "1.5 hours",
    bestTimeToVisit: "Morning",
    indicativeCost: "₹30 entry (indicative)",
    lat: 11.7036,
    lng: 75.9578,
    relatedPlaceIds: ["nearby-edakkal"],
    verificationStatus: "unverified",
  },
  // Kovalam
  {
    id: "nearby-lighthousebeach",
    parentDestinationId: "kovalam",
    name: "Lighthouse Beach",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
    category: "beaches",
    description: "Kovalam's main crescent beach, with a working lighthouse you can climb for a coastline view.",
    highlights: ["Lighthouse climb", "Beachfront cafes", "Surfing lessons nearby"],
    whyVisit: "The most walkable, best-equipped beach in the area for a first visit.",
    distanceFromDestinationKm: 1,
    recommendedDuration: "2-3 hours",
    bestTimeToVisit: "Late afternoon",
    indicativeCost: "₹30 lighthouse entry (indicative)",
    lat: 8.4005,
    lng: 76.9787,
    relatedPlaceIds: ["nearby-vizhinjam"],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-vizhinjam",
    parentDestinationId: "kovalam",
    name: "Vizhinjam Fishing Harbour",
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1000&q=80",
    category: "culture",
    description: "A working fishing harbour and mosque headland just south of the main beaches.",
    highlights: ["Working fishing harbour", "Headland mosque", "Local seafood stalls"],
    whyVisit: "A glimpse of everyday coastal life just minutes from the resort strip.",
    distanceFromDestinationKm: 3,
    recommendedDuration: "1 hour",
    bestTimeToVisit: "Early morning",
    indicativeCost: "Free (indicative)",
    lat: 8.3796,
    lng: 76.9975,
    relatedPlaceIds: ["nearby-lighthousebeach", "nearby-poovar"],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-poovar",
    parentDestinationId: "kovalam",
    name: "Poovar Backwaters",
    image: "https://images.unsplash.com/photo-1704365159747-1f7b8913044f?auto=format&fit=crop&w=1000&q=80",
    category: "nature",
    description: "A rare spot where backwaters, river, and the Arabian Sea meet, best seen from a boat.",
    highlights: ["Boat cruise", "Golden sandbar", "Mangrove backwaters"],
    whyVisit: "A backwater experience without needing a separate trip to Alleppey.",
    distanceFromDestinationKm: 18,
    recommendedDuration: "Half-day",
    bestTimeToVisit: "Morning",
    indicativeCost: "₹500 boat (indicative)",
    lat: 8.3098,
    lng: 77.0797,
    relatedPlaceIds: ["nearby-vizhinjam"],
    verificationStatus: "unverified",
  },
  // Kochi
  {
    id: "nearby-fortkochi",
    parentDestinationId: "kochi",
    name: "Fort Kochi Walk",
    image: "https://images.unsplash.com/photo-1590123732197-e7079d2ceb89?auto=format&fit=crop&w=1000&q=80",
    category: "heritage",
    description: "Chinese fishing nets, colonial streets, and a seafront promenade in Kochi's oldest quarter.",
    highlights: ["Chinese fishing nets", "St. Francis Church", "Seafront cafes"],
    whyVisit: "The most atmospheric few hours Kochi has to offer, all walkable.",
    distanceFromDestinationKm: 1,
    recommendedDuration: "2-3 hours",
    bestTimeToVisit: "Sunset",
    indicativeCost: "Free (indicative)",
    lat: 9.9658,
    lng: 76.2424,
    relatedPlaceIds: ["nearby-mattancherry", "nearby-jewtown"],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-mattancherry",
    parentDestinationId: "kochi",
    name: "Mattancherry Palace",
    image: "https://images.unsplash.com/photo-1590123732197-e7079d2ceb89?auto=format&fit=crop&w=1000&q=80",
    category: "heritage",
    description: "A 16th-century Dutch palace with Kerala mural paintings depicting Hindu epics.",
    highlights: ["Kerala mural art", "Royal artifacts", "Dutch-era architecture"],
    whyVisit: "Kochi's best indoor heritage stop, especially useful in the midday heat.",
    distanceFromDestinationKm: 3,
    recommendedDuration: "1 hour",
    bestTimeToVisit: "Midday",
    indicativeCost: "₹20 entry (indicative)",
    lat: 9.9580,
    lng: 76.2601,
    relatedPlaceIds: ["nearby-fortkochi", "nearby-jewtown"],
    verificationStatus: "verified",
  },
  {
    id: "nearby-jewtown",
    parentDestinationId: "kochi",
    name: "Jew Town & Spice Markets",
    image: "https://images.unsplash.com/photo-1590123732197-e7079d2ceb89?auto=format&fit=crop&w=1000&q=80",
    category: "food",
    description: "Antique shops and open-air spice warehouses along Kochi's historic Jewish quarter.",
    highlights: ["Spice warehouses", "Antique shops", "Paradesi Synagogue"],
    whyVisit: "The best place in Kochi to shop and smell Kerala's spice trade firsthand.",
    distanceFromDestinationKm: 3,
    recommendedDuration: "1.5 hours",
    bestTimeToVisit: "Afternoon",
    indicativeCost: "Free to browse (indicative)",
    lat: 9.9579,
    lng: 76.2593,
    relatedPlaceIds: ["nearby-mattancherry"],
    verificationStatus: "unverified",
  },
  // Discovery-only destinations — lighter coverage
  {
    id: "nearby-varkala-cliff",
    parentDestinationId: "disc-varkala",
    name: "Varkala Cliff Walk",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
    category: "viewpoint",
    description: "A clifftop promenade of cafes and shops directly overlooking Papanasam Beach below.",
    highlights: ["Cliffside cafes", "Sunset views", "Beach access via steps"],
    whyVisit: "Varkala's single defining experience — nowhere else in Kerala looks quite like this.",
    distanceFromDestinationKm: 1,
    recommendedDuration: "2-3 hours",
    bestTimeToVisit: "Sunset",
    indicativeCost: "Free (indicative)",
    lat: 8.7308,
    lng: 76.7036,
    relatedPlaceIds: ["nearby-sivagiri"],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-sivagiri",
    parentDestinationId: "disc-varkala",
    name: "Sivagiri Mutt",
    image: "https://images.unsplash.com/photo-1704365159747-1f7b8913044f?auto=format&fit=crop&w=1000&q=80",
    category: "pilgrimage",
    description: "A pilgrimage hill shrine founded by social reformer Sree Narayana Guru.",
    highlights: ["Hilltop shrine", "Pilgrimage significance", "Quiet gardens"],
    whyVisit: "A culturally significant, uncrowded stop a short ride from the cliff.",
    distanceFromDestinationKm: 3,
    recommendedDuration: "1 hour",
    bestTimeToVisit: "Morning",
    indicativeCost: "Free (indicative)",
    lat: 8.7217,
    lng: 76.7284,
    relatedPlaceIds: ["nearby-varkala-cliff"],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-birdsanctuary",
    parentDestinationId: "disc-kumarakom",
    name: "Kumarakom Bird Sanctuary",
    image: "https://images.unsplash.com/photo-1704365159747-1f7b8913044f?auto=format&fit=crop&w=1000&q=80",
    category: "wildlife",
    description: "A waterbird sanctuary on Vembanad Lake, busiest with migratory species in winter.",
    highlights: ["Migratory birds", "Lakeside boardwalk", "Boat-in access"],
    whyVisit: "One of South India's best-known birding spots, right on the lake.",
    distanceFromDestinationKm: 3,
    recommendedDuration: "2 hours",
    bestTimeToVisit: "November to February mornings",
    indicativeCost: "₹100 entry (indicative)",
    lat: 9.5,
    lng: 76.5167,
    relatedPlaceIds: [],
    verificationStatus: "verified",
  },
  {
    id: "nearby-bekalfort",
    parentDestinationId: "disc-bekal",
    name: "Bekal Fort",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
    category: "heritage",
    description: "A 17th-century laterite fort built right at the edge of the Arabian Sea.",
    highlights: ["Sea-facing ramparts", "Fort watchtower", "Sunset point"],
    whyVisit: "The largest and best-preserved fort on Kerala's coastline.",
    distanceFromDestinationKm: 1,
    recommendedDuration: "1.5 hours",
    bestTimeToVisit: "Sunset",
    indicativeCost: "₹25 entry (indicative)",
    lat: 12.3886,
    lng: 75.0326,
    relatedPlaceIds: [],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-vagamonmeadows",
    parentDestinationId: "disc-vagamon",
    name: "Vagamon Meadows & Pine Forest",
    image: "https://images.unsplash.com/photo-1585640036119-ce2bf9c502d8?auto=format&fit=crop&w=1000&q=80",
    category: "nature",
    description: "Open rolling meadows bordered by a planted pine forest, popular for paragliding.",
    highlights: ["Paragliding launch site", "Pine forest walk", "Open meadow views"],
    whyVisit: "Vagamon's centerpiece landscape and its main adventure-sport draw.",
    distanceFromDestinationKm: 2,
    recommendedDuration: "2 hours",
    bestTimeToVisit: "Morning",
    indicativeCost: "₹2,500 paragliding (indicative)",
    lat: 9.6935,
    lng: 76.8977,
    relatedPlaceIds: [],
    verificationStatus: "unverified",
  },
  {
    id: "nearby-vazhachal",
    parentDestinationId: "disc-athirappilly",
    name: "Vazhachal Falls",
    image: "https://images.unsplash.com/photo-1609666790939-01d31de28fba?auto=format&fit=crop&w=1000&q=80",
    category: "waterfall",
    description: "A wide, multi-stream cascade a short drive upstream from Athirappilly.",
    highlights: ["Wide rock-face cascade", "Riverside walk", "Forest backdrop"],
    whyVisit: "Usually paired with Athirappilly as a two-waterfall half-day.",
    distanceFromDestinationKm: 5,
    recommendedDuration: "1 hour",
    bestTimeToVisit: "Monsoon to winter",
    indicativeCost: "₹40 entry (indicative)",
    lat: 10.3103,
    lng: 76.5786,
    relatedPlaceIds: [],
    verificationStatus: "verified",
  },
  {
    id: "nearby-vadakkunnathan",
    parentDestinationId: "disc-thrissur",
    name: "Vadakkunnathan Temple",
    image: "https://images.unsplash.com/photo-1704365159747-1f7b8913044f?auto=format&fit=crop&w=1000&q=80",
    category: "pilgrimage",
    description: "An ancient Shiva temple at Thrissur's center, the focal point of the Thrissur Pooram festival.",
    highlights: ["Classical Kerala temple architecture", "Pooram festival grounds", "Central town location"],
    whyVisit: "The spiritual and cultural heart of Thrissur, in the middle of the old town.",
    distanceFromDestinationKm: 1,
    recommendedDuration: "1 hour",
    bestTimeToVisit: "Early morning",
    indicativeCost: "Free (indicative)",
    lat: 10.5276,
    lng: 76.2144,
    relatedPlaceIds: [],
    verificationStatus: "unverified",
  },
  // --- Kerala-wide coverage expansion (added this session) ---------------
  {
    id: "nearby-ashtamudi",
    parentDestinationId: "disc-kollam",
    name: "Ashtamudi Lake",
    image: "https://images.unsplash.com/photo-1593693411515-c20261bcad6e?auto=format&fit=crop&w=1000&q=80",
    category: "nature",
    description:
      "Kerala's second-largest wetland and backwater system, an eight-armed (\"ashta-mudi\") lake used for houseboat cruises and the state's Nehru Trophy boat race.",
    highlights: ["Houseboat cruises", "Palm-fringed backwater villages", "Monroe Island canals"],
    whyVisit: "A genuine backwater experience without Alleppey's peak-season crowding.",
    distanceFromDestinationKm: 2,
    recommendedDuration: "Half-day",
    bestTimeToVisit: "November to February",
    indicativeCost: "₹500-1500 boat cruise (indicative)",
    lat: 8.983,
    lng: 76.6,
    relatedPlaceIds: [],
    verificationStatus: "needs-review",
    dataSource: "Wikipedia: Ashtamudi Lake (mirrors of the infobox disagree by ~1.5-2km; the most widely repeated figure was used)",
    lastVerifiedDate: "2026-12-06",
  },
  {
    id: "nearby-sabarimala",
    parentDestinationId: "disc-pathanamthitta",
    name: "Sabarimala",
    image: "https://images.unsplash.com/photo-1747801712919-27e9ba27b479?auto=format&fit=crop&w=1000&q=80",
    category: "pilgrimage",
    description:
      "A hilltop Ayyappa shrine inside the Periyar Tiger Reserve forest, reached on foot and one of the most-visited pilgrimage sites in India during its open season.",
    highlights: ["Hilltop forest shrine", "Pamba river base camp", "Mandalam-Makaravilakku pilgrimage season"],
    whyVisit: "A nationally significant pilgrimage site, not a leisure stop — only relevant to itineraries built around visiting it.",
    distanceFromDestinationKm: 72,
    recommendedDuration: "Full day (including the forest approach trek)",
    bestTimeToVisit: "Mid-November to mid-January (main pilgrimage season); closed outside its published opening periods",
    indicativeCost: "Free entry; trek/transport costs vary (indicative)",
    lat: 9.4346,
    lng: 77.0813,
    relatedPlaceIds: [],
    verificationStatus: "verified",
    dataSource: "Wikipedia: Sabarimala Temple infobox coordinates, cross-checked against Kerala Tourism's published Sabarimala coordinates (agree to within ~10m)",
    lastVerifiedDate: "2026-12-06",
    accessibilityInfo: "Steep forest approach on foot; not wheelchair-accessible. Subject to its own temple entry rules — confirm current requirements directly with official sources before planning a visit.",
  },
  {
    id: "nearby-malampuzha",
    parentDestinationId: "disc-palakkad",
    name: "Malampuzha Dam & Garden",
    image: "https://images.unsplash.com/photo-1585640036119-ce2bf9c502d8?auto=format&fit=crop&w=1000&q=80",
    category: "nature",
    description:
      "Kerala's largest dam, paired with a terraced ornamental garden, rock garden, snake park, and an aerial ropeway over the reservoir.",
    highlights: ["Ornamental garden", "Aerial ropeway over the reservoir", "Fantasy Park & rock garden"],
    whyVisit: "A relaxed, family-friendly day stop, and Palakkad's single best-known attraction.",
    distanceFromDestinationKm: 13,
    recommendedDuration: "2-3 hours",
    bestTimeToVisit: "November to February",
    indicativeCost: "₹30-100 garden entry (indicative)",
    lat: 10.8305,
    lng: 76.6838,
    relatedPlaceIds: [],
    verificationStatus: "verified",
    dataSource: "Wikipedia: Malampuzha Dam infobox coordinates",
    lastVerifiedDate: "2026-12-06",
  },
  {
    id: "nearby-teakmuseum",
    parentDestinationId: "disc-nilambur",
    name: "Teak Museum, Nilambur",
    image: "https://images.unsplash.com/photo-1747801712919-27e9ba27b479?auto=format&fit=crop&w=1000&q=80",
    category: "heritage",
    description:
      "The world's only teak museum, run by the Kerala Forest Research Institute, next to the world's oldest man-made teak plantation.",
    highlights: ["World's oldest planted teak plantation nearby", "Centuries-old teak trunk cross-section", "Timber-harvesting history exhibits"],
    whyVisit: "A genuinely unusual, single-subject museum found nowhere else in Kerala.",
    distanceFromDestinationKm: 3,
    recommendedDuration: "1-1.5 hours",
    bestTimeToVisit: "October to March",
    indicativeCost: "₹20-50 entry (indicative)",
    lat: 11.3001,
    lng: 76.2505,
    relatedPlaceIds: [],
    verificationStatus: "verified",
    dataSource: "Wikipedia: Teak Museum infobox coordinates",
    lastVerifiedDate: "2026-12-06",
  },
  {
    id: "nearby-kappadbeach",
    parentDestinationId: "disc-kozhikode",
    name: "Kappad Beach",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
    category: "beaches",
    description:
      "The beach where Vasco da Gama landed in 1498, opening the sea route between Europe and India — a quiet stretch with a small memorial pillar.",
    highlights: ["Vasco da Gama landing memorial", "Quiet, uncrowded sand", "Rocky northern cove"],
    whyVisit: "A beach with a genuinely significant, singular place in world trade history.",
    distanceFromDestinationKm: 16,
    recommendedDuration: "1-2 hours",
    bestTimeToVisit: "October to March",
    indicativeCost: "Free (indicative)",
    lat: 11.385,
    lng: 75.7175,
    relatedPlaceIds: [],
    verificationStatus: "verified",
    dataSource: "Wikipedia: Kappad infobox coordinates",
    lastVerifiedDate: "2026-12-06",
  },
  {
    id: "nearby-angelofort",
    parentDestinationId: "disc-kannur",
    name: "St. Angelo Fort",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
    category: "heritage",
    description:
      "A triangular laterite fort built by the Portuguese in 1505 on a Kannur headland, later held by the Dutch and then the British.",
    highlights: ["Sea-facing ramparts", "Colonial-era watchtowers", "Headland views over Kannur's coastline"],
    whyVisit: "One of the oldest surviving European forts on the Malabar coast.",
    distanceFromDestinationKm: 3,
    recommendedDuration: "1-1.5 hours",
    bestTimeToVisit: "October to March",
    indicativeCost: "Free (indicative)",
    lat: 11.8542,
    lng: 75.3718,
    relatedPlaceIds: [],
    verificationStatus: "verified",
    dataSource: "Wikipedia: St. Angelo Fort infobox coordinates",
    lastVerifiedDate: "2026-12-06",
  },
];

/** Returns every nearby place filed under `destinationId`, with
 *  `distanceFromDestinationKm` replaced by a real haversine straight-line
 *  distance computed from the stored coordinates (Phase 4: "replace
 *  hand-authored nearby distances with calculations based on coordinates").
 *  Still a straight-line distance, not a road distance — the UI's
 *  IndicativeTag next to it reflects that, not that the number is made up.
 *  Falls back to the original hand-authored figure only if either
 *  coordinate is invalid, which the audit in scripts/discovery-audit.ts
 *  confirms does not currently happen for any entry. */
export function getNearbyPlaces(destinationId: string): NearbyPlace[] {
  const parent = getDiscoveryDestinationById(destinationId);
  return NEARBY_PLACES.filter((p) => p.parentDestinationId === destinationId).map((p) => {
    if (!parent || !isValidCoordinate(parent) || !isValidCoordinate(p)) return p;
    return { ...p, distanceFromDestinationKm: Math.round(haversineDistanceKm(parent, p) * 10) / 10 };
  });
}

export function getNearbyPlaceById(id: string) {
  return NEARBY_PLACES.find((p) => p.id === id);
}

export function getRelatedPlaces(place: NearbyPlace): NearbyPlace[] {
  return place.relatedPlaceIds
    .map((id) => getNearbyPlaceById(id))
    .filter((p): p is NearbyPlace => Boolean(p));
}

// ---------------------------------------------------------------------
// Route Discovery
// ---------------------------------------------------------------------

export const ROUTE_HIGHWAY_STOPS: RouteHighwayStop[] = [
  {
    id: "route-cheeyappara",
    name: "Cheeyappara Waterfalls",
    image: "https://images.unsplash.com/photo-1609666790939-01d31de28fba?auto=format&fit=crop&w=1000&q=80",
    category: "waterfall",
    description: "A seven-step cascade right beside the Kochi–Munnar highway, an easy roadside stop.",
    lat: 10.0661,
    lng: 76.7936,
    betweenIds: ["kochi", "munnar"],
    detourKm: 0.5,
    detourMinutes: 10,
    recommendedDuration: "20-30 minutes",
    calculationMethod: "manual-estimate",
    confidence: "indicative",
  },
  {
    id: "route-valara",
    name: "Valara Waterfalls",
    image: "https://images.unsplash.com/photo-1609666790939-01d31de28fba?auto=format&fit=crop&w=1000&q=80",
    category: "waterfall",
    description: "A roadside waterfall a few kilometers before Cheeyappara on the same highway stretch.",
    lat: 10.0612,
    lng: 76.7726,
    betweenIds: ["kochi", "munnar"],
    detourKm: 0.3,
    detourMinutes: 8,
    recommendedDuration: "15-20 minutes",
    calculationMethod: "manual-estimate",
    confidence: "indicative",
  },
  {
    id: "route-neriamangalam",
    name: "Neriamangalam Riverside",
    image: "https://images.unsplash.com/photo-1747801712919-27e9ba27b479?auto=format&fit=crop&w=1000&q=80",
    category: "nature",
    description: "A calm Periyar riverside stretch popular for a quick break on the ghat-road climb.",
    lat: 10.1086,
    lng: 76.6815,
    betweenIds: ["kochi", "munnar"],
    detourKm: 0.2,
    detourMinutes: 10,
    recommendedDuration: "15 minutes",
    calculationMethod: "manual-estimate",
    confidence: "indicative",
  },
  {
    id: "route-anakkara",
    name: "Anakkara Viewpoint",
    image: "https://images.unsplash.com/photo-1676776292724-9ae4990e1590?auto=format&fit=crop&w=1000&q=80",
    category: "viewpoint",
    description: "A hillside clearing on the Munnar–Thekkady road overlooking cardamom-hill terrain.",
    lat: 9.8311,
    lng: 77.0964,
    betweenIds: ["munnar", "thekkady"],
    detourKm: 1,
    detourMinutes: 12,
    recommendedDuration: "20-30 minutes",
    calculationMethod: "manual-estimate",
    confidence: "indicative",
  },
  {
    id: "route-vagamonstop",
    name: "Vagamon Meadows Detour",
    image: "https://images.unsplash.com/photo-1585640036119-ce2bf9c502d8?auto=format&fit=crop&w=1000&q=80",
    category: "nature",
    description: "A worthwhile side-trip off the Kochi-area highway for travelers heading toward Thekkady via the hills.",
    lat: 9.6935,
    lng: 76.8977,
    betweenIds: ["kochi", "thekkady"],
    detourKm: 18,
    detourMinutes: 35,
    recommendedDuration: "2-3 hours",
    calculationMethod: "manual-estimate",
    confidence: "indicative",
  },
  {
    id: "route-marari",
    name: "Marari Beach Stopover",
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1000&q=80",
    category: "beaches",
    description: "A quiet beach break on the Kochi–Alleppey coastal road.",
    lat: 9.5959,
    lng: 76.2906,
    betweenIds: ["kochi", "alleppey"],
    detourKm: 4,
    detourMinutes: 10,
    recommendedDuration: "1-2 hours",
    calculationMethod: "manual-estimate",
    confidence: "indicative",
  },
  {
    id: "route-varkalastop",
    name: "Varkala Cliff Stopover",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
    category: "beaches",
    description: "A scenic break on the long Kochi/Alleppey–Kovalam coastal drive.",
    lat: 8.7308,
    lng: 76.7036,
    betweenIds: ["alleppey", "kovalam"],
    detourKm: 6,
    detourMinutes: 15,
    recommendedDuration: "2-3 hours",
    calculationMethod: "manual-estimate",
    confidence: "indicative",
  },
];

/** `detourKm` on each returned stop is replaced with a real cross-track
 *  geometry calculation (straight-line distance from the stop to the
 *  origin-destination line — lib/discovery/geo.ts's crossTrackDistanceKm),
 *  whenever both endpoint destinations are in the catalog with valid
 *  coordinates. This is still a geometric estimate, not a road-network
 *  result — `confidence` stays "indicative", and `detourMinutes` stays the
 *  original hand-authored figure, since converting a distance to a travel
 *  time honestly needs a real road speed, not an invented one. A richer,
 *  OSRM-backed calculation (lib/discovery/route-intelligence.ts's
 *  `calculateRealRouteDetour`) exists for later adoption — see that file's
 *  header comment for why it isn't wired in here. */
export function getRouteHighwayStopsBetween(idA: string, idB: string): RouteHighwayStop[] {
  const stops = ROUTE_HIGHWAY_STOPS.filter(
    (s) => (s.betweenIds[0] === idA && s.betweenIds[1] === idB) || (s.betweenIds[0] === idB && s.betweenIds[1] === idA)
  );
  const origin = getDiscoveryDestinationById(idA);
  const destination = getDiscoveryDestinationById(idB);
  if (!origin || !destination || !isValidCoordinate(origin) || !isValidCoordinate(destination)) return stops;

  return stops.map((stop) => {
    if (!isValidCoordinate(stop)) return stop;
    const detourKm = Math.round(crossTrackDistanceKm(stop, origin, destination) * 10) / 10;
    return { ...stop, detourKm, calculationMethod: "cross-track-geometry" as const, confidence: "indicative" as const };
  });
}
