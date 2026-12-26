import { DiscoveryDestination, getDiscoveryDestinationById } from "./discovery-data";

/**
 * Theme-based trip planning: the traveller picks what the trip is about
 * (Ayurveda, wildlife, backwaters, ...) and the Destinations step suggests
 * the places that fit, best match first, each with why it fits.
 *
 * Places are Discovery Engine destinations (lib/discovery-data.ts), so a
 * suggested place is added to the trip exactly like one found through
 * "Discover more places". Reasons and night counts are demo guidance.
 */

export type TripThemeId =
  | "ayurveda"
  | "wildlife"
  | "backwaters"
  | "beaches"
  | "hills"
  | "adventure"
  | "heritage"
  | "pilgrimage"
  | "food";

export interface ThemePlace {
  destinationId: string;
  why: string;
  nights: number;
}

export interface TripTheme {
  id: TripThemeId;
  label: string;
  tagline: string;
  emoji: string;
  /** What a trip on this theme usually includes, shown under the title. */
  experiences: string[];
  places: ThemePlace[];
}

export const TRIP_THEMES: TripTheme[] = [
  {
    id: "ayurveda",
    label: "Ayurveda & Wellness",
    tagline: "Rejuvenation treatments, yoga and slow days by the sea or backwaters",
    emoji: "🌿",
    experiences: ["Ayurvedic massage & therapies", "Yoga and meditation", "Wellness resorts", "Healthy Kerala cuisine"],
    places: [
      { destinationId: "kovalam", why: "Long-established Ayurveda resorts and therapy centres along the beach", nights: 3 },
      { destinationId: "disc-varkala", why: "Cliff-top yoga, Ayurveda centres and a calm beach to unwind", nights: 2 },
      { destinationId: "disc-kumarakom", why: "Quiet backwater wellness retreats on Vembanad Lake", nights: 2 },
      { destinationId: "disc-palakkad", why: "Traditional Ayurveda hospitals and a slower village pace", nights: 2 },
      { destinationId: "disc-thrissur", why: "Home to well-known traditional Ayurveda institutions", nights: 1 },
    ],
  },
  {
    id: "wildlife",
    label: "Forest & Wildlife",
    tagline: "Tiger reserves, rainforests, elephants and birdlife",
    emoji: "🐘",
    experiences: ["Jungle safaris", "Nature walks with forest guides", "Bird watching", "Forest stays"],
    places: [
      { destinationId: "thekkady", why: "Periyar Tiger Reserve: boat safari, bamboo rafting and jungle walks", nights: 2 },
      { destinationId: "wayanad", why: "Wildlife sanctuaries, elephants and misty forest trails", nights: 2 },
      { destinationId: "disc-athirappilly", why: "Rainforest around Kerala's largest waterfall", nights: 1 },
      { destinationId: "disc-nilambur", why: "Old teak forests and tribal heritage in the Western Ghats", nights: 1 },
      { destinationId: "munnar", why: "Eravikulam National Park, home of the Nilgiri tahr", nights: 2 },
      { destinationId: "disc-kumarakom", why: "Bird sanctuary with migratory birds on the lake", nights: 1 },
    ],
  },
  {
    id: "backwaters",
    label: "Backwaters & Houseboats",
    tagline: "Houseboat nights, village canals and lakeside sunsets",
    emoji: "🛶",
    experiences: ["Overnight houseboat", "Canoe rides through villages", "Toddy shop food", "Lakeside resorts"],
    places: [
      { destinationId: "alleppey", why: "Kerala's houseboat capital with endless canals", nights: 2 },
      { destinationId: "disc-kumarakom", why: "Vembanad Lake resorts and sunset cruises", nights: 2 },
      { destinationId: "disc-kollam", why: "Ashtamudi Lake: quieter backwaters, fewer crowds", nights: 1 },
      { destinationId: "kochi", why: "Harbour, Chinese fishing nets and island ferries", nights: 1 },
    ],
  },
  {
    id: "beaches",
    label: "Beaches & Coast",
    tagline: "Golden beaches, cliffs, lighthouses and seafood",
    emoji: "🏖️",
    experiences: ["Beach stays", "Sunset points", "Seafood shacks", "Water sports"],
    places: [
      { destinationId: "kovalam", why: "Crescent beaches and the lighthouse viewpoint", nights: 2 },
      { destinationId: "disc-varkala", why: "Dramatic red cliffs right above the sea", nights: 2 },
      { destinationId: "disc-bekal", why: "Beach beside a huge seaside fort", nights: 1 },
      { destinationId: "disc-kozhikode", why: "Kappad beach and Malabar seafood", nights: 1 },
      { destinationId: "disc-kannur", why: "Drive-in Muzhappilangad beach and quiet coves", nights: 1 },
    ],
  },
  {
    id: "hills",
    label: "Hill Stations & Tea",
    tagline: "Tea gardens, cool weather and mountain views",
    emoji: "⛰️",
    experiences: ["Tea estate visits", "Viewpoints and sunrise", "Spice plantations", "Cottage stays"],
    places: [
      { destinationId: "munnar", why: "Rolling tea estates and high mountain viewpoints", nights: 2 },
      { destinationId: "disc-vagamon", why: "Pine forests and open green meadows", nights: 1 },
      { destinationId: "wayanad", why: "Coffee and tea plantations with misty hills", nights: 2 },
      { destinationId: "thekkady", why: "Cardamom and spice plantations in cool hills", nights: 1 },
    ],
  },
  {
    id: "adventure",
    label: "Adventure & Trekking",
    tagline: "Treks, paragliding, rafting and waterfalls",
    emoji: "🧗",
    experiences: ["Mountain treks", "Paragliding", "Bamboo rafting", "Waterfall hikes"],
    places: [
      { destinationId: "munnar", why: "Treks to high peaks and tea-country trails", nights: 2 },
      { destinationId: "disc-vagamon", why: "Paragliding and rock climbing", nights: 1 },
      { destinationId: "wayanad", why: "Chembra peak trek and cave climbs", nights: 2 },
      { destinationId: "disc-athirappilly", why: "Waterfall hikes through the forest", nights: 1 },
      { destinationId: "thekkady", why: "Bamboo rafting and border hiking trails", nights: 1 },
    ],
  },
  {
    id: "heritage",
    label: "Heritage & Culture",
    tagline: "Forts, palaces, temple arts, Kathakali and Theyyam",
    emoji: "🏛️",
    experiences: ["Heritage walks", "Kathakali and Theyyam", "Forts and palaces", "Local markets"],
    places: [
      { destinationId: "kochi", why: "Fort Kochi, Mattancherry Palace and Jew Town", nights: 2 },
      { destinationId: "disc-thrissur", why: "Kerala's cultural capital, home of Thrissur Pooram", nights: 1 },
      { destinationId: "disc-kannur", why: "Theyyam rituals and St. Angelo Fort", nights: 1 },
      { destinationId: "disc-palakkad", why: "Tipu's fort and old agraharam streets", nights: 1 },
      { destinationId: "disc-kozhikode", why: "Historic port of the spice trade", nights: 1 },
    ],
  },
  {
    id: "pilgrimage",
    label: "Pilgrimage & Spiritual",
    tagline: "Temples, churches and mosques of Kerala",
    emoji: "🛕",
    experiences: ["Temple and shrine visits", "Festivals", "Spiritual retreats", "Guided darshan"],
    places: [
      { destinationId: "disc-pathanamthitta", why: "Gateway to Sabarimala and Aranmula", nights: 1 },
      { destinationId: "disc-thrissur", why: "Vadakkunnathan temple, near Guruvayur", nights: 1 },
      { destinationId: "disc-varkala", why: "Janardhana Swamy temple and Sivagiri", nights: 1 },
      { destinationId: "kochi", why: "Historic churches, synagogue and mosques", nights: 1 },
    ],
  },
  {
    id: "food",
    label: "Food Trails",
    tagline: "Malabar biryani, seafood, sadya and toddy-shop classics",
    emoji: "🍛",
    experiences: ["Street food walks", "Cooking classes", "Seafood", "Traditional sadya"],
    places: [
      { destinationId: "disc-kozhikode", why: "Malabar biryani, halwa and street food", nights: 1 },
      { destinationId: "kochi", why: "Seafood, cafés and Kerala-Portuguese dishes", nights: 1 },
      { destinationId: "alleppey", why: "Karimeen fry and toddy-shop meals by the canals", nights: 1 },
      { destinationId: "disc-thrissur", why: "Traditional vegetarian sadya", nights: 1 },
      { destinationId: "disc-kannur", why: "Malabar home-style cooking and snacks", nights: 1 },
    ],
  },
];

export function getTripTheme(id: string | null | undefined): TripTheme | null {
  return TRIP_THEMES.find((t) => t.id === id) ?? null;
}

export interface ThemeSuggestion {
  destination: DiscoveryDestination;
  why: string;
  nights: number;
  /** Other themes this place also fits, for a "Also good for" line. */
  alsoFits: TripTheme[];
}

/** The theme's places in its own order, with the destination record. */
export function suggestPlacesForTheme(themeId: TripThemeId): ThemeSuggestion[] {
  const theme = getTripTheme(themeId);
  if (!theme) return [];
  return theme.places.flatMap((p) => {
    const destination = getDiscoveryDestinationById(p.destinationId);
    if (!destination) return [];
    const alsoFits = TRIP_THEMES.filter((t) => t.id !== themeId && t.places.some((tp) => tp.destinationId === p.destinationId));
    return [{ destination, why: p.why, nights: p.nights, alsoFits }];
  });
}
