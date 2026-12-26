/**
 * Demo listings for six Kerala destinations the catalogs had nothing for:
 * Varkala, Vagamon, Athirappilly, Thrissur, Pathanamthitta and
 * Thiruvananthapuram.
 *
 * Written once here in a neutral shape; each catalog turns these into its
 * own record type (lib/mock-hotel-catalog.ts, lib/mock-restaurant-catalog.ts,
 * lib/mock-activity-catalog.ts for trip planning, and the standalone
 * booking flows' lib/hotel-booking-data.ts, lib/restaurant-booking-data.ts,
 * lib/activity-booking-data.ts). Every business name is fictional demo
 * data. This file imports nothing, so any catalog can import it.
 */

export type PlaceImage = "beach" | "hill" | "forest" | "heritage" | "town" | "lake" | "pool";
export type StayKind = "Resort" | "Hotel" | "Homestay" | "Heritage";
export type StayTier = "premium" | "mid" | "budget";
export type MenuStyle = "southIndian" | "seafood" | "multiCuisine" | "cafe" | "veg" | "syrian" | "malabar";
export type Meal = "breakfast" | "lunch" | "dinner";

export interface PlaceStay {
  slug: string;
  name: string;
  kind: StayKind;
  area: string;
  km: number;
  /** Out of 5. */
  rating: number;
  reviews: number;
  tier: StayTier;
  view: string;
  /** Price of the main room per night; a second, larger room is derived. */
  price: number;
  description: string;
  image: PlaceImage;
  /** Extra amenities beyond the tier's standard set, e.g. "Ayurveda Spa". */
  extras?: string[];
}

export interface PlaceRestaurant {
  slug: string;
  name: string;
  cuisine: string;
  diet: "veg" | "veg-and-non-veg";
  priceTier: "₹" | "₹₹" | "₹₹₹";
  rating: number;
  reviews: number;
  capacity: number;
  area: string;
  km: number;
  menu: MenuStyle;
  meals: Meal[];
  amenities: string[];
  description: string;
}

export interface PlaceActivity {
  slug: string;
  name: string;
  category: "Adventure" | "Nature" | "Tours" | "Culture";
  durationHours: number;
  capacity: number;
  pricing: "per_person" | "per_group";
  price: number;
  rating: number;
  reviews: number;
  difficulty: "Easy" | "Moderate" | "Challenging";
  area: string;
  lat: number;
  lng: number;
  description: string;
  highlights: string[];
  included: string[];
  excluded: string[];
  meetingPoint: string;
  times: string[];
  image: PlaceImage;
}

export interface MorePlace {
  /** The id KERALA_LOCATIONS / discovery use (and the hotel and activity
   *  booking flows). */
  id: string;
  /** The restaurant booking flow uses plain ids ("kollam"). */
  restaurantFlowId: string;
  name: string;
  heroImage: PlaceImage;
  stays: PlaceStay[];
  restaurants: PlaceRestaurant[];
  activities: PlaceActivity[];
}

const B = ["breakfast", "lunch", "dinner"] as Meal[];
const LD = ["lunch", "dinner"] as Meal[];

export const MORE_PLACES: MorePlace[] = [
  {
    id: "disc-varkala",
    restaurantFlowId: "varkala",
    name: "Varkala",
    heroImage: "beach",
    stays: [
      { slug: "cliff-edge-resort", name: "Cliff Edge Resort", kind: "Resort", area: "North Cliff", km: 1.2, rating: 4.6, reviews: 88, tier: "premium", view: "Sea view", price: 7800, description: "A cliff-top resort with an infinity pool looking straight down the red laterite cliffs to the Arabian Sea.", image: "beach", extras: ["Ayurveda Spa", "Yoga Deck"] },
      { slug: "papanasam-beach-homestay", name: "Papanasam Beach Homestay", kind: "Homestay", area: "Near Papanasam Beach", km: 0.8, rating: 4.2, reviews: 41, tier: "budget", view: "Garden view", price: 1800, description: "A family-run homestay a short walk from the beach steps, with home-cooked Kerala breakfast.", image: "town" },
      { slug: "janardhana-heritage-inn", name: "Janardhana Heritage Inn", kind: "Heritage", area: "Temple Junction", km: 0.4, rating: 4.3, reviews: 36, tier: "mid", view: "Courtyard view", price: 3400, description: "A restored nalukettu-style house near the old temple, with wooden pillars and a quiet courtyard.", image: "heritage", extras: ["Ayurveda Treatments"] },
      { slug: "varkala-station-hotel", name: "Varkala Station Hotel", kind: "Hotel", area: "Railway station road", km: 2.5, rating: 3.7, reviews: 29, tier: "budget", view: "Street view", price: 1200, description: "A plain, clean hotel convenient for early trains and group check-ins.", image: "town" },
    ],
    restaurants: [
      { slug: "cliff-top-seafood-shack", name: "Cliff Top Seafood Shack", cuisine: "Kerala · Seafood", diet: "veg-and-non-veg", priceTier: "₹₹", rating: 4.5, reviews: 320, capacity: 60, area: "North Cliff", km: 1.1, menu: "seafood", meals: LD, amenities: ["Scenic View", "Group Seating"], description: "Catch-of-the-day grills served on the cliff edge at sunset." },
      { slug: "sea-breeze-cafe-varkala", name: "Sea Breeze Cafe", cuisine: "Cafe", diet: "veg-and-non-veg", priceTier: "₹₹", rating: 4.3, reviews: 210, capacity: 40, area: "North Cliff", km: 1.0, menu: "cafe", meals: B, amenities: ["Wi-Fi", "Scenic View"], description: "Smoothie bowls, pancakes and coffee with a view of the paragliders." },
      { slug: "temple-road-sadya-house", name: "Temple Road Sadya House", cuisine: "South Indian · Vegetarian", diet: "veg", priceTier: "₹", rating: 4.4, reviews: 260, capacity: 80, area: "Temple Junction", km: 0.3, menu: "veg", meals: ["breakfast", "lunch"], amenities: ["Family Seating", "Group Seating"], description: "Banana-leaf sadya at lunch and idli-dosa breakfasts for large groups." },
      { slug: "helipad-multicuisine", name: "Helipad Multicuisine", cuisine: "Multi-cuisine", diet: "veg-and-non-veg", priceTier: "₹₹", rating: 4.0, reviews: 150, capacity: 90, area: "Helipad", km: 0.9, menu: "multiCuisine", meals: B, amenities: ["AC", "Group Seating", "Parking"], description: "A large, air-conditioned hall that handles school and tour groups." },
    ],
    activities: [
      { slug: "varkala-paragliding", name: "Tandem Paragliding over the Cliffs", category: "Adventure", durationHours: 1, capacity: 4, pricing: "per_person", price: 3500, rating: 4.7, reviews: 96, difficulty: "Moderate", area: "Varkala · North Cliff", lat: 8.7408, lng: 76.7036, description: "A tandem flight along the cliffs with a certified pilot, weather permitting.", highlights: ["Certified tandem pilot", "Cliff and sea views", "GoPro photos on request"], included: ["Flight", "Safety gear"], excluded: ["Video package", "Transport"], meetingPoint: "North Cliff helipad", times: ["10:00", "15:30"], image: "beach" },
      { slug: "varkala-surf-lesson", name: "Beginner Surf Lesson", category: "Adventure", durationHours: 2, capacity: 8, pricing: "per_person", price: 1800, rating: 4.5, reviews: 74, difficulty: "Moderate", area: "Varkala · Black Beach", lat: 8.7445, lng: 76.7012, description: "A first surf lesson on the gentler Black Beach waves with a local instructor.", highlights: ["Board and rash vest", "Small groups", "Beginner-friendly waves"], included: ["Board", "Instructor"], excluded: ["Photos", "Food"], meetingPoint: "Black Beach surf school hut", times: ["07:00", "16:00"], image: "beach" },
      { slug: "varkala-cliff-walk", name: "Cliff and Temple Heritage Walk", category: "Culture", durationHours: 2, capacity: 20, pricing: "per_person", price: 500, rating: 4.3, reviews: 52, difficulty: "Easy", area: "Varkala · Temple Junction", lat: 8.7333, lng: 76.7111, description: "A guided walk from the old temple and tank down to Papanasam beach and up the cliff path.", highlights: ["Temple history", "Papanasam beach", "Mineral springs"], included: ["Guide"], excluded: ["Entry offerings", "Transport"], meetingPoint: "Temple Junction", times: ["06:30", "16:30"], image: "heritage" },
      { slug: "varkala-kappil-kayak", name: "Kappil Backwater Kayaking", category: "Nature", durationHours: 2.5, capacity: 10, pricing: "per_person", price: 1200, rating: 4.6, reviews: 61, difficulty: "Easy", area: "Kappil · 8 km north of Varkala", lat: 8.7779, lng: 76.6806, description: "Kayak where the Kappil backwater meets the sea, through quiet coconut-lined channels.", highlights: ["Backwater meets the sea", "Bird watching", "Sunrise slot"], included: ["Kayak", "Life jacket", "Guide"], excluded: ["Transport to Kappil"], meetingPoint: "Kappil boat jetty", times: ["06:30", "16:00"], image: "lake" },
    ],
  },
  {
    id: "disc-vagamon",
    restaurantFlowId: "vagamon",
    name: "Vagamon",
    heroImage: "hill",
    stays: [
      { slug: "pine-valley-resort", name: "Pine Valley Resort", kind: "Resort", area: "Near the pine forest", km: 2.0, rating: 4.5, reviews: 67, tier: "premium", view: "Valley view", price: 6900, description: "Cottages on a misty slope beside the pine forest, with a bonfire area for groups.", image: "hill" },
      { slug: "meadows-tent-camp", name: "Meadows Tent Camp", kind: "Resort", area: "Vagamon meadows", km: 3.5, rating: 4.2, reviews: 48, tier: "mid", view: "Meadow view", price: 3200, description: "Furnished tents with attached baths on the rolling meadows, popular with student groups.", image: "forest" },
      { slug: "tea-hills-homestay", name: "Tea Hills Homestay", kind: "Homestay", area: "Tea estate road", km: 1.5, rating: 4.3, reviews: 33, tier: "budget", view: "Tea garden view", price: 2000, description: "A planter's family home among tea bushes, with Kerala meals on request.", image: "hill" },
      { slug: "vagamon-town-lodge", name: "Vagamon Town Lodge", kind: "Hotel", area: "Town junction", km: 0.3, rating: 3.6, reviews: 22, tier: "budget", view: "Street view", price: 1300, description: "A simple lodge at the junction, handy for bus arrivals.", image: "town" },
    ],
    restaurants: [
      { slug: "hilltop-kitchen-vagamon", name: "Hilltop Kitchen", cuisine: "Kerala · Multi-cuisine", diet: "veg-and-non-veg", priceTier: "₹₹", rating: 4.3, reviews: 180, capacity: 70, area: "Pine forest road", km: 1.8, menu: "multiCuisine", meals: B, amenities: ["Scenic View", "Group Seating", "Parking"], description: "Kerala and North Indian dishes in a glass-walled hall above the valley." },
      { slug: "planters-tea-room", name: "Planters' Tea Room", cuisine: "Cafe", diet: "veg-and-non-veg", priceTier: "₹", rating: 4.4, reviews: 140, capacity: 35, area: "Tea estate road", km: 1.4, menu: "cafe", meals: ["breakfast", "lunch"], amenities: ["Scenic View"], description: "Estate tea, cutlets and banana fritters on a veranda over the tea slopes." },
      { slug: "syrian-kitchen-vagamon", name: "Kottayam Syrian Kitchen", cuisine: "Syrian Christian", diet: "veg-and-non-veg", priceTier: "₹₹", rating: 4.5, reviews: 165, capacity: 50, area: "Town junction", km: 0.4, menu: "syrian", meals: LD, amenities: ["Family Seating", "Group Seating"], description: "Appam, stew and duck roast in the central Travancore style." },
      { slug: "vagamon-veg-meals", name: "Vagamon Veg Meals", cuisine: "South Indian · Vegetarian", diet: "veg", priceTier: "₹", rating: 4.1, reviews: 95, capacity: 60, area: "Town junction", km: 0.2, menu: "veg", meals: B, amenities: ["Group Seating"], description: "Unlimited vegetarian meals and quick breakfasts for groups." },
    ],
    activities: [
      { slug: "vagamon-paragliding", name: "Paragliding at the Meadows", category: "Adventure", durationHours: 1, capacity: 4, pricing: "per_person", price: 3800, rating: 4.7, reviews: 83, difficulty: "Moderate", area: "Vagamon · Paragliding point", lat: 9.6866, lng: 76.9050, description: "Tandem paragliding from the meadow slopes, run in the winter flying season.", highlights: ["Tandem flight", "Rolling meadows", "Season Oct–May"], included: ["Flight", "Safety gear"], excluded: ["Video package"], meetingPoint: "Paragliding point car park", times: ["10:00", "14:30"], image: "hill" },
      { slug: "vagamon-pine-forest-walk", name: "Pine Forest and Meadows Walk", category: "Nature", durationHours: 2, capacity: 25, pricing: "per_person", price: 400, rating: 4.4, reviews: 70, difficulty: "Easy", area: "Vagamon · Pine forest", lat: 9.6860, lng: 76.9205, description: "A guided walk through the planted pine forest and over the open meadows.", highlights: ["Pine forest", "Meadow viewpoints", "Easy for all ages"], included: ["Guide"], excluded: ["Entry ticket", "Food"], meetingPoint: "Pine forest entrance", times: ["08:00", "15:00"], image: "forest" },
      { slug: "vagamon-kurisumala-trek", name: "Kurisumala Hill Trek", category: "Adventure", durationHours: 3, capacity: 15, pricing: "per_person", price: 600, rating: 4.5, reviews: 44, difficulty: "Challenging", area: "Vagamon · Kurisumala", lat: 9.7034, lng: 76.8890, description: "A steep morning trek up Kurisumala hill, past the old monastery dairy farm.", highlights: ["Hilltop views", "Monastery dairy", "Sunrise start"], included: ["Guide", "Water"], excluded: ["Transport"], meetingPoint: "Kurisumala base", times: ["06:00"], image: "hill" },
      { slug: "vagamon-tea-factory-visit", name: "Tea Estate and Factory Visit", category: "Tours", durationHours: 1.5, capacity: 30, pricing: "per_person", price: 350, rating: 4.2, reviews: 58, difficulty: "Easy", area: "Vagamon · Tea estate", lat: 9.6750, lng: 76.9100, description: "See tea plucked, withered and rolled, and taste three grades at the end.", highlights: ["Tea processing", "Tasting", "Good for school groups"], included: ["Guide", "Tasting"], excluded: ["Tea purchases"], meetingPoint: "Estate factory gate", times: ["09:30", "14:00"], image: "hill" },
    ],
  },
  {
    id: "disc-athirappilly",
    restaurantFlowId: "athirappilly",
    name: "Athirappilly",
    heroImage: "forest",
    stays: [
      { slug: "rainforest-falls-resort", name: "Rainforest Falls Resort", kind: "Resort", area: "Facing the falls", km: 1.0, rating: 4.7, reviews: 92, tier: "premium", view: "Waterfall view", price: 9200, description: "Rooms and decks facing the Athirappilly falls across the Chalakudy river gorge.", image: "forest", extras: ["Guided Nature Treks"] },
      { slug: "chalakudy-riverside-cottages", name: "Chalakudy Riverside Cottages", kind: "Resort", area: "Chalakudy river bank", km: 3.0, rating: 4.3, reviews: 51, tier: "mid", view: "River view", price: 4200, description: "Cottages on the river bank with a private bathing ghat and forest walks.", image: "lake" },
      { slug: "vazhachal-forest-homestay", name: "Vazhachal Forest Homestay", kind: "Homestay", area: "Vazhachal road", km: 5.0, rating: 4.1, reviews: 27, tier: "budget", view: "Forest view", price: 2200, description: "A small homestay on the forest edge; hornbills are often seen at breakfast.", image: "forest", extras: ["Guided Forest Treks"] },
      { slug: "athirappilly-gate-lodge", name: "Athirappilly Gate Lodge", kind: "Hotel", area: "Near the forest check post", km: 0.6, rating: 3.6, reviews: 19, tier: "budget", view: "Garden view", price: 1400, description: "Basic rooms near the check post for groups visiting the falls for a day.", image: "town" },
    ],
    restaurants: [
      { slug: "falls-view-restaurant", name: "Falls View Restaurant", cuisine: "Kerala · Multi-cuisine", diet: "veg-and-non-veg", priceTier: "₹₹", rating: 4.2, reviews: 230, capacity: 120, area: "Near the falls entrance", km: 0.5, menu: "multiCuisine", meals: B, amenities: ["Group Seating", "Parking", "AC"], description: "A large hall that serves tour buses quickly, with Kerala meals and fried rice." },
      { slug: "river-fish-kitchen", name: "River Fish Kitchen", cuisine: "Kerala · Seafood", diet: "veg-and-non-veg", priceTier: "₹₹", rating: 4.4, reviews: 150, capacity: 45, area: "Chalakudy river bank", km: 2.8, menu: "seafood", meals: LD, amenities: ["Scenic View"], description: "Pearl spot fry and river fish curry on a riverside terrace." },
      { slug: "forest-canteen-vazhachal", name: "Vazhachal Forest Canteen", cuisine: "South Indian · Vegetarian", diet: "veg", priceTier: "₹", rating: 4.0, reviews: 110, capacity: 50, area: "Vazhachal", km: 5.0, menu: "veg", meals: B, amenities: ["Group Seating"], description: "Simple vegetarian meals and snacks run by the forest community." },
      { slug: "tribal-honey-cafe", name: "Tribal Honey Cafe", cuisine: "Cafe", diet: "veg", priceTier: "₹", rating: 4.3, reviews: 85, capacity: 25, area: "Athirappilly junction", km: 0.8, menu: "cafe", meals: ["breakfast", "lunch"], amenities: ["Scenic View"], description: "Forest honey drinks, kappa and tea from local cooperatives." },
    ],
    activities: [
      { slug: "athirappilly-falls-trek", name: "Waterfall Base Trek", category: "Nature", durationHours: 2, capacity: 30, pricing: "per_person", price: 300, rating: 4.7, reviews: 210, difficulty: "Moderate", area: "Athirappilly falls", lat: 10.2851, lng: 76.5698, description: "Walk down the forest path to the base of Kerala's largest waterfall.", highlights: ["Base of the falls", "Forest path", "Spray viewpoint"], included: ["Guide"], excluded: ["Forest entry ticket"], meetingPoint: "Falls entrance gate", times: ["08:30", "11:00", "14:30"], image: "forest" },
      { slug: "athirappilly-hornbill-birding", name: "Hornbill Bird Watching", category: "Nature", durationHours: 3, capacity: 10, pricing: "per_group", price: 3500, rating: 4.6, reviews: 38, difficulty: "Easy", area: "Vazhachal forest", lat: 10.2960, lng: 76.6080, description: "An early drive and walk with a naturalist to spot great hornbills in the riverine forest.", highlights: ["Four hornbill species", "Naturalist guide", "Binoculars provided"], included: ["Naturalist", "Binoculars"], excluded: ["Transport", "Breakfast"], meetingPoint: "Vazhachal forest office", times: ["06:00"], image: "forest" },
      { slug: "athirappilly-vazhachal-tour", name: "Athirappilly–Vazhachal Falls Tour", category: "Tours", durationHours: 4, capacity: 40, pricing: "per_person", price: 700, rating: 4.4, reviews: 120, difficulty: "Easy", area: "Athirappilly · Vazhachal", lat: 10.2851, lng: 76.5698, description: "A half-day group tour covering both falls and the Charpa roadside cascade.", highlights: ["Two waterfalls", "Charpa cascade", "Suits school groups"], included: ["Guide", "Entry coordination"], excluded: ["Bus", "Food"], meetingPoint: "Athirappilly junction", times: ["09:00", "13:30"], image: "forest" },
      { slug: "athirappilly-river-bamboo-raft", name: "Chalakudy River Bamboo Raft", category: "Adventure", durationHours: 1.5, capacity: 6, pricing: "per_group", price: 2400, rating: 4.3, reviews: 29, difficulty: "Moderate", area: "Chalakudy river", lat: 10.2905, lng: 76.5800, description: "A calm-water bamboo raft ride with local guides, run when the river is safe.", highlights: ["Bamboo raft", "Local guides", "Calm stretch only"], included: ["Raft", "Life jackets", "Guides"], excluded: ["Transport"], meetingPoint: "Riverside cottages ghat", times: ["09:00", "15:00"], image: "lake" },
    ],
  },
  {
    id: "disc-thrissur",
    restaurantFlowId: "thrissur",
    name: "Thrissur",
    heroImage: "heritage",
    stays: [
      { slug: "round-heritage-hotel", name: "Round Heritage Hotel", kind: "Heritage", area: "Swaraj Round", km: 0.3, rating: 4.4, reviews: 76, tier: "mid", view: "City view", price: 3600, description: "An old merchant's building on the Round, a few minutes' walk from Vadakkunnathan temple.", image: "heritage" },
      { slug: "pooram-grand-hotel", name: "Pooram Grand Hotel", kind: "Hotel", area: "MG Road", km: 1.0, rating: 4.2, reviews: 110, tier: "mid", view: "City view", price: 3000, description: "A modern business hotel with banquet halls that take large wedding and school groups.", image: "pool" },
      { slug: "peechi-lakeside-resort", name: "Peechi Lakeside Resort", kind: "Resort", area: "Peechi dam", km: 20.0, rating: 4.3, reviews: 39, tier: "premium", view: "Lake view", price: 5600, description: "A quiet lakeside resort near Peechi dam, about 40 minutes from the city.", image: "lake", extras: ["Ayurveda Spa", "Yoga"] },
      { slug: "railway-road-residency", name: "Railway Road Residency", kind: "Hotel", area: "Railway station road", km: 1.5, rating: 3.6, reviews: 44, tier: "budget", view: "Street view", price: 1250, description: "A budget hotel near the railway and KSRTC stations.", image: "town" },
    ],
    restaurants: [
      { slug: "round-veg-sadya", name: "Round Veg Sadya Hall", cuisine: "South Indian · Vegetarian", diet: "veg", priceTier: "₹", rating: 4.5, reviews: 410, capacity: 150, area: "Swaraj Round", km: 0.2, menu: "veg", meals: B, amenities: ["Group Seating", "Family Seating"], description: "A big vegetarian hall known for its Onam-style sadya and quick group service." },
      { slug: "thrissur-biryani-house", name: "Thrissur Biryani House", cuisine: "Malabar · Biryani", diet: "veg-and-non-veg", priceTier: "₹₹", rating: 4.3, reviews: 290, capacity: 80, area: "MG Road", km: 0.9, menu: "malabar", meals: LD, amenities: ["AC", "Group Seating"], description: "Dum biryani, ghee rice and beef fry, with an AC hall for groups." },
      { slug: "east-fort-cafe", name: "East Fort Cafe", cuisine: "Cafe", diet: "veg-and-non-veg", priceTier: "₹", rating: 4.1, reviews: 130, capacity: 40, area: "East Fort", km: 1.2, menu: "cafe", meals: ["breakfast", "lunch"], amenities: ["Wi-Fi"], description: "Coffee, puffs and sandwiches near the cathedral and the museum." },
      { slug: "chettiyangadi-family-restaurant", name: "Chettiyangadi Family Restaurant", cuisine: "Kerala · Multi-cuisine", diet: "veg-and-non-veg", priceTier: "₹₹", rating: 4.2, reviews: 200, capacity: 100, area: "Shoranur road", km: 1.8, menu: "multiCuisine", meals: B, amenities: ["AC", "Parking", "Group Seating"], description: "A family restaurant with parking for buses and a separate group hall." },
    ],
    activities: [
      { slug: "thrissur-temple-heritage-walk", name: "Vadakkunnathan Temple Heritage Walk", category: "Culture", durationHours: 2, capacity: 25, pricing: "per_person", price: 400, rating: 4.6, reviews: 140, difficulty: "Easy", area: "Thrissur · Swaraj Round", lat: 10.5244, lng: 76.2144, description: "A guided walk around the temple grounds and the Round, the stage of the Thrissur Pooram.", highlights: ["Temple architecture", "Pooram stories", "Thekkinkadu maidanam"], included: ["Guide"], excluded: ["Temple offerings"], meetingPoint: "Thekke Gopuram (south gate)", times: ["07:00", "16:30"], image: "heritage" },
      { slug: "thrissur-museum-zoo", name: "Museum and Zoo Visit", category: "Tours", durationHours: 3, capacity: 50, pricing: "per_person", price: 250, rating: 4.1, reviews: 95, difficulty: "Easy", area: "Thrissur · Chembukkavu", lat: 10.5320, lng: 76.2240, description: "The state museum, art museum and zoo, a common stop for school trips.", highlights: ["State museum", "Art museum", "Zoo"], included: ["Guide", "Group entry coordination"], excluded: ["Entry tickets"], meetingPoint: "Museum main gate", times: ["10:00", "14:00"], image: "heritage" },
      { slug: "thrissur-kalamandalam-visit", name: "Kerala Kalamandalam Visit", category: "Culture", durationHours: 3, capacity: 30, pricing: "per_person", price: 600, rating: 4.7, reviews: 66, difficulty: "Easy", area: "Cheruthuruthy · 30 km from Thrissur", lat: 10.7390, lng: 76.2790, description: "Watch Kathakali and Mohiniyattam classes at the arts academy on a weekday morning.", highlights: ["Live classes", "Kathakali make-up", "Koothambalam theatre"], included: ["Guide", "Entry"], excluded: ["Transport"], meetingPoint: "Kalamandalam front office", times: ["09:30"], image: "heritage" },
      { slug: "thrissur-peechi-boating", name: "Peechi Dam Boating", category: "Nature", durationHours: 1.5, capacity: 20, pricing: "per_person", price: 300, rating: 4.0, reviews: 48, difficulty: "Easy", area: "Peechi", lat: 10.5300, lng: 76.3700, description: "A boat ride on the Peechi reservoir with the dam gardens afterwards.", highlights: ["Reservoir boat ride", "Dam gardens", "Wildlife sanctuary edge"], included: ["Boat ride", "Life jackets"], excluded: ["Transport"], meetingPoint: "Peechi boat landing", times: ["10:00", "15:00"], image: "lake" },
    ],
  },
  {
    id: "disc-pathanamthitta",
    restaurantFlowId: "pathanamthitta",
    name: "Pathanamthitta",
    heroImage: "forest",
    stays: [
      { slug: "gavi-eco-lodge", name: "Gavi Eco Lodge", kind: "Resort", area: "Gavi forest", km: 18.0, rating: 4.5, reviews: 47, tier: "premium", view: "Forest view", price: 6200, description: "Forest-department-style cottages beside the Gavi lake, booked with a guided stay.", image: "forest" },
      { slug: "aranmula-heritage-house", name: "Aranmula Heritage House", kind: "Heritage", area: "Aranmula", km: 12.0, rating: 4.4, reviews: 31, tier: "mid", view: "River view", price: 3800, description: "A traditional tharavad on the Pamba river near the Aranmula temple and boat race course.", image: "heritage" },
      { slug: "konni-river-homestay", name: "Konni River Homestay", kind: "Homestay", area: "Konni", km: 10.0, rating: 4.1, reviews: 24, tier: "budget", view: "Garden view", price: 1900, description: "A homestay near the Konni elephant camp and Adavi coracle point.", image: "lake" },
      { slug: "pathanamthitta-central-hotel", name: "Pathanamthitta Central Hotel", kind: "Hotel", area: "Central junction", km: 0.3, rating: 3.7, reviews: 52, tier: "budget", view: "City view", price: 1400, description: "A central hotel used by pilgrims heading to Sabarimala.", image: "town" },
    ],
    restaurants: [
      { slug: "pamba-veg-meals", name: "Pamba Veg Meals", cuisine: "South Indian · Vegetarian", diet: "veg", priceTier: "₹", rating: 4.3, reviews: 260, capacity: 120, area: "Central junction", km: 0.2, menu: "veg", meals: B, amenities: ["Group Seating"], description: "Pure vegetarian meals that serve large pilgrim groups quickly." },
      { slug: "aranmula-palli-sadya-hall", name: "Aranmula Sadya Hall", cuisine: "Kerala · Vegetarian feast", diet: "veg", priceTier: "₹₹", rating: 4.6, reviews: 120, capacity: 200, area: "Aranmula", km: 12.0, menu: "veg", meals: ["lunch"], amenities: ["Group Seating", "Family Seating"], description: "Feast-style sadya with many dishes, served to groups by prior booking." },
      { slug: "konni-spice-kitchen", name: "Konni Spice Kitchen", cuisine: "Syrian Christian", diet: "veg-and-non-veg", priceTier: "₹₹", rating: 4.2, reviews: 90, capacity: 45, area: "Konni", km: 10.0, menu: "syrian", meals: LD, amenities: ["Family Seating"], description: "Central Travancore dishes: kappa, fish curry and pork ularthiyathu." },
      { slug: "pathanamthitta-family-dine", name: "Family Dine Pathanamthitta", cuisine: "Kerala · Multi-cuisine", diet: "veg-and-non-veg", priceTier: "₹₹", rating: 4.0, reviews: 140, capacity: 90, area: "Ring road", km: 0.8, menu: "multiCuisine", meals: B, amenities: ["AC", "Parking", "Group Seating"], description: "Multi-cuisine with bus parking, open early for pilgrim season." },
    ],
    activities: [
      { slug: "pathanamthitta-gavi-jeep-safari", name: "Gavi Forest Jeep Safari", category: "Nature", durationHours: 5, capacity: 6, pricing: "per_group", price: 4800, rating: 4.6, reviews: 72, difficulty: "Easy", area: "Gavi", lat: 9.4370, lng: 77.1660, description: "A guided jeep drive through cardamom hills and forest to the Gavi lake.", highlights: ["Forest drive", "Gavi lake", "Wildlife sightings"], included: ["Jeep", "Forest guide"], excluded: ["Food", "Forest entry fees"], meetingPoint: "Gavi check post", times: ["07:00"], image: "forest" },
      { slug: "pathanamthitta-adavi-coracle", name: "Adavi Coracle Ride", category: "Adventure", durationHours: 1, capacity: 4, pricing: "per_group", price: 900, rating: 4.4, reviews: 88, difficulty: "Easy", area: "Konni · Adavi", lat: 9.2340, lng: 76.9000, description: "A round bamboo coracle ride on the Kallar river through bamboo-lined banks.", highlights: ["Bamboo coracle", "Kallar river", "Bamboo hut stays nearby"], included: ["Coracle", "Boatman", "Life jackets"], excluded: ["Transport"], meetingPoint: "Adavi eco-tourism centre", times: ["09:00", "11:00", "14:00", "16:00"], image: "lake" },
      { slug: "pathanamthitta-konni-elephant-camp", name: "Konni Elephant Camp Visit", category: "Tours", durationHours: 1.5, capacity: 40, pricing: "per_person", price: 250, rating: 4.0, reviews: 64, difficulty: "Easy", area: "Konni", lat: 9.2280, lng: 76.8700, description: "Visit the old elephant training centre and museum with a guide.", highlights: ["Elephant museum", "Kraal history", "Good for families"], included: ["Guide"], excluded: ["Entry ticket"], meetingPoint: "Elephant camp gate", times: ["09:30", "14:00"], image: "forest" },
      { slug: "pathanamthitta-aranmula-mirror-tour", name: "Aranmula Mirror and Temple Tour", category: "Culture", durationHours: 2, capacity: 20, pricing: "per_person", price: 450, rating: 4.5, reviews: 41, difficulty: "Easy", area: "Aranmula", lat: 9.3290, lng: 76.6880, description: "See how the metal Aranmula mirror is cast, then visit the riverside temple.", highlights: ["Metal mirror workshop", "Parthasarathy temple", "Snake-boat history"], included: ["Guide", "Workshop visit"], excluded: ["Purchases"], meetingPoint: "Aranmula temple east gate", times: ["10:00", "15:00"], image: "heritage" },
    ],
  },
  {
    id: "disc-thiruvananthapuram",
    restaurantFlowId: "thiruvananthapuram",
    name: "Thiruvananthapuram",
    heroImage: "heritage",
    stays: [
      { slug: "east-fort-heritage-stay", name: "East Fort Heritage Stay", kind: "Heritage", area: "East Fort", km: 0.5, rating: 4.4, reviews: 58, tier: "mid", view: "Courtyard view", price: 3900, description: "A restored Travancore-era house near the Padmanabhaswamy temple and the fort.", image: "heritage" },
      { slug: "capital-grand-hotel", name: "Capital Grand Hotel", kind: "Hotel", area: "Thampanoor", km: 1.0, rating: 4.2, reviews: 140, tier: "mid", view: "City view", price: 3300, description: "A large hotel opposite the central station and bus stand, used for group arrivals.", image: "pool" },
      { slug: "veli-lagoon-resort", name: "Veli Lagoon Resort", kind: "Resort", area: "Veli", km: 9.0, rating: 4.5, reviews: 49, tier: "premium", view: "Lagoon view", price: 6800, description: "A resort where the Veli lagoon meets the sea, close to the airport.", image: "lake" },
      { slug: "museum-road-homestay", name: "Museum Road Homestay", kind: "Homestay", area: "Museum road", km: 2.0, rating: 4.1, reviews: 27, tier: "budget", view: "Garden view", price: 1800, description: "A quiet homestay near the museum and zoo, with Kerala breakfasts.", image: "town" },
    ],
    restaurants: [
      { slug: "fort-veg-meals-tvm", name: "Fort Veg Meals", cuisine: "South Indian · Vegetarian", diet: "veg", priceTier: "₹", rating: 4.4, reviews: 380, capacity: 120, area: "East Fort", km: 0.4, menu: "veg", meals: B, amenities: ["Group Seating", "Family Seating"], description: "A busy vegetarian meals hall beside the fort gate." },
      { slug: "statue-junction-cafe", name: "Statue Junction Cafe", cuisine: "Cafe", diet: "veg-and-non-veg", priceTier: "₹", rating: 4.2, reviews: 190, capacity: 45, area: "Statue", km: 1.2, menu: "cafe", meals: ["breakfast", "lunch"], amenities: ["Wi-Fi", "AC"], description: "Filter coffee, cutlets and sandwiches near the Secretariat." },
      { slug: "shanghumugham-seafood", name: "Shanghumugham Seafood Grill", cuisine: "Kerala · Seafood", diet: "veg-and-non-veg", priceTier: "₹₹", rating: 4.5, reviews: 240, capacity: 70, area: "Shanghumugham beach", km: 7.0, menu: "seafood", meals: LD, amenities: ["Scenic View", "Group Seating"], description: "Grilled fish and prawn moilee near the beach and its mermaid sculpture." },
      { slug: "capital-biryani-centre", name: "Capital Biryani Centre", cuisine: "Malabar · Biryani", diet: "veg-and-non-veg", priceTier: "₹₹", rating: 4.1, reviews: 210, capacity: 90, area: "Pattom", km: 3.0, menu: "malabar", meals: LD, amenities: ["AC", "Parking", "Group Seating"], description: "Biryani and Malabar dishes with an AC hall for tour groups." },
    ],
    activities: [
      { slug: "tvm-padmanabhaswamy-heritage-walk", name: "Fort and Temple Heritage Walk", category: "Culture", durationHours: 2, capacity: 25, pricing: "per_person", price: 450, rating: 4.6, reviews: 120, difficulty: "Easy", area: "Thiruvananthapuram · East Fort", lat: 8.4828, lng: 76.9436, description: "A guided walk around the East Fort, the temple tank and the Kuthira Malika palace.", highlights: ["Temple tank", "Kuthira Malika palace", "Fort streets"], included: ["Guide"], excluded: ["Palace entry ticket"], meetingPoint: "East Fort gate", times: ["07:00", "16:00"], image: "heritage" },
      { slug: "tvm-napier-museum-zoo", name: "Napier Museum and Zoo", category: "Tours", durationHours: 3, capacity: 50, pricing: "per_person", price: 250, rating: 4.3, reviews: 160, difficulty: "Easy", area: "Thiruvananthapuram · Museum", lat: 8.5090, lng: 76.9550, description: "The museum's Indo-Saracenic building, the art gallery and the zoo, a classic school-trip stop.", highlights: ["Napier Museum", "Sree Chitra art gallery", "Zoo"], included: ["Guide", "Group entry coordination"], excluded: ["Entry tickets"], meetingPoint: "Museum main gate", times: ["10:00", "14:00"], image: "heritage" },
      { slug: "tvm-veli-boating", name: "Veli Lagoon Boating", category: "Nature", durationHours: 1, capacity: 20, pricing: "per_person", price: 200, rating: 4.1, reviews: 98, difficulty: "Easy", area: "Veli", lat: 8.5100, lng: 76.8890, description: "Pedal and speed boats on the lagoon, with the floating bridge to the beach.", highlights: ["Lagoon boating", "Floating bridge", "Sculpture garden"], included: ["Boat ride", "Life jackets"], excluded: ["Transport"], meetingPoint: "Veli tourist village boat club", times: ["10:00", "13:00", "16:00"], image: "lake" },
      { slug: "tvm-ponmudi-day-trip", name: "Ponmudi Hills Day Trip", category: "Nature", durationHours: 7, capacity: 15, pricing: "per_person", price: 1500, rating: 4.5, reviews: 54, difficulty: "Moderate", area: "Ponmudi · 60 km from the city", lat: 8.7600, lng: 77.1170, description: "A day trip up 22 hairpin bends to the Ponmudi hilltop, with a short trek to the viewpoint.", highlights: ["22 hairpin bends", "Hilltop viewpoint", "Golden Valley stop"], included: ["Guide", "Shared vehicle"], excluded: ["Food", "Entry fees"], meetingPoint: "Thampanoor bus stand", times: ["07:00"], image: "hill" },
    ],
  },
];

/** A second, larger room priced from the first. */
export function familyRoomPrice(stay: PlaceStay) {
  return Math.round((stay.price * 1.55) / 100) * 100;
}
