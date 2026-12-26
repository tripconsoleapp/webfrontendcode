/**
 * Standalone Restaurant Booking — MOCK catalog (frontend-only).
 *
 * Deliberately separate from lib/mock-restaurant-catalog.ts, which belongs
 * to the Trip Builder's day-wise Meal Planning flow (tied to a trip's
 * destinations/nights). This standalone "Book a single table" flow has its
 * own reservation lifecycle — a guest picks one dish each, not a day/meal
 * slot — and must not be coupled to Trip Builder state. The shape below
 * intentionally mirrors that catalog's conventions (Restaurant → menu
 * categories → items) for visual/naming consistency, but nothing here is
 * imported from it.
 */

import { MORE_PLACES, type MenuStyle } from "./more-places";

export type DietType = "veg" | "veg-and-non-veg";
export type MenuItemDiet = "veg" | "non-veg" | "vegan";
export type PriceTier = "₹" | "₹₹" | "₹₹₹";

export interface RestaurantDestination {
  id: string;
  name: string;
  region: string;
  heroImage: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  diet: MenuItemDiet;
  spicy?: boolean;
  popular?: boolean;
  imageUrl?: string;
}

export interface MenuCategory {
  id: string;
  name: string;
  items: MenuItem[];
}

export interface Restaurant {
  id: string;
  destinationId: string;
  name: string;
  cuisine: string;
  dietType: DietType;
  priceTier: PriceTier;
  rating: number;
  reviewCount: number;
  locationLabel: string;
  distanceFromCenterKm: number;
  amenities: string[];
  description: string;
  heroImage: string;
  galleryImages: string[];
  menu: MenuCategory[];
  /** Curated flag for the standalone flow's "Popular" teaser — independent
   *  of the Trip Builder catalog's own notion of popularity. */
  popular?: boolean;
}

export const RESTAURANT_DESTINATIONS: RestaurantDestination[] = [
  { id: "munnar", name: "Munnar", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1598091383021-15ddea10925d?auto=format&fit=crop&w=800&q=80" },
  { id: "thekkady", name: "Thekkady", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1609920658906-8223bd289001?auto=format&fit=crop&w=800&q=80" },
  { id: "kovalam", name: "Kovalam", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1540202404-a2f29016b523?auto=format&fit=crop&w=800&q=80" },
  { id: "alappuzha", name: "Alappuzha", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1593693411515-c20261bcad6e?auto=format&fit=crop&w=800&q=80" },
  { id: "wayanad", name: "Wayanad", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=800&q=80" },
  { id: "kochi", name: "Kochi", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1583395363028-3e2ebf33ea5c?auto=format&fit=crop&w=800&q=80" },
  { id: "kollam", name: "Kollam", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1593693411515-c20261bcad6e?auto=format&fit=crop&w=800&q=80" },
  { id: "kumarakom", name: "Kumarakom", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1609766857041-ed402ea8069a?auto=format&fit=crop&w=800&q=80" },
  { id: "palakkad", name: "Palakkad", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80" },
  { id: "nilambur", name: "Nilambur", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=800&q=80" },
  { id: "kozhikode", name: "Kozhikode", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1540202404-a2f29016b523?auto=format&fit=crop&w=800&q=80" },
  { id: "kannur", name: "Kannur", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80" },
  { id: "kasaragod", name: "Kasaragod (Bekal)", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80" },
  { id: "sabarimala", name: "Sabarimala", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=80" },
  { id: "guruvayur", name: "Guruvayur", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80" },
  { id: "erumeli", name: "Erumeli", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=80" },
  { id: "chottanikkara", name: "Chottanikkara", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1583395363028-3e2ebf33ea5c?auto=format&fit=crop&w=800&q=80" },
  { id: "ambalapuzha", name: "Ambalapuzha", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1593693411515-c20261bcad6e?auto=format&fit=crop&w=800&q=80" },
  { id: "varkala", name: "Varkala", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80" },
  { id: "vagamon", name: "Vagamon", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1598091383021-15ddea10925d?auto=format&fit=crop&w=800&q=80" },
  { id: "athirappilly", name: "Athirappilly", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=800&q=80" },
  { id: "thrissur", name: "Thrissur", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80" },
  { id: "pathanamthitta", name: "Pathanamthitta", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=800&q=80" },
  { id: "thiruvananthapuram", name: "Thiruvananthapuram", region: "Kerala", heroImage: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80" },
];

const IMG = {
  southIndianInterior: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
  cozyInterior: "https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1200&q=80",
  fineDining: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80",
  dosa: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=700&q=80",
  idliThali: "https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=700&q=80",
  southThali: "https://images.unsplash.com/photo-1567337710282-00832b415979?auto=format&fit=crop&w=700&q=80",
  curry: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=700&q=80",
  biryani: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=700&q=80",
  biryaniAlt: "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=700&q=80",
  noodles: "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=700&q=80",
  burger: "https://images.unsplash.com/photo-1571091718767-18b5b1457add?auto=format&fit=crop&w=700&q=80",
  dessert: "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=700&q=80",
  mocktail: "https://images.unsplash.com/photo-1560508180-03f285f67ded?auto=format&fit=crop&w=700&q=80",
  seafood: "https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=700&q=80",
  seafoodInterior: "https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&w=1200&q=80",
  parotta: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=700&q=80",
  halwa: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=700&q=80",
  duckRoast: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=700&q=80",
  appamStew: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=700&q=80",
  bakeryInterior: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80",
  pastry: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=80",
  premiumPlating: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80",
  toddyShop: "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?auto=format&fit=crop&w=1200&q=80",
};

function southIndianMenu(): MenuCategory[] {
  return [
    {
      id: "starters",
      name: "Starters",
      items: [{ id: "vada", name: "Medu Vada (2 pcs)", description: "Crispy lentil fritters with sambar and chutney", price: 80, diet: "veg", imageUrl: IMG.idliThali }],
    },
    {
      id: "main-course",
      name: "Main Course",
      items: [
        { id: "masala-dosa", name: "Masala Dosa", description: "Crispy dosa with spiced potato masala", price: 120, diet: "veg", popular: true, imageUrl: IMG.dosa },
        { id: "idli", name: "Idli (2 pcs)", description: "Steamed rice cakes with sambar and chutney", price: 80, diet: "veg", imageUrl: IMG.idliThali },
        { id: "uttapam", name: "Uttapam", description: "Thick savoury rice pancake with onion and chilli", price: 140, diet: "veg", imageUrl: IMG.southThali },
        { id: "chicken-chettinad", name: "Chicken Chettinad", description: "Spicy Chettinad-style chicken curry", price: 280, diet: "non-veg", spicy: true, imageUrl: IMG.curry },
        { id: "mutton-biryani", name: "Mutton Biryani", description: "Slow-cooked mutton biryani with raita", price: 320, diet: "non-veg", popular: true, imageUrl: IMG.biryani },
        { id: "fish-curry", name: "Fish Curry Meals", description: "Kerala-style fish curry with rice and sides", price: 260, diet: "non-veg", spicy: true, imageUrl: IMG.curry },
      ],
    },
    {
      id: "desserts",
      name: "Desserts",
      items: [{ id: "payasam", name: "Payasam", description: "Traditional Kerala sweet milk pudding", price: 90, diet: "veg", imageUrl: IMG.dessert }],
    },
    {
      id: "beverages",
      name: "Beverages",
      items: [
        { id: "filter-coffee", name: "Filter Coffee", description: "South Indian filter coffee", price: 60, diet: "veg", imageUrl: IMG.mocktail },
        { id: "fresh-lime", name: "Fresh Lime Soda", description: "Sweet or salted lime soda", price: 70, diet: "vegan", imageUrl: IMG.mocktail },
      ],
    },
  ];
}

function multiCuisineMenu(): MenuCategory[] {
  return [
    {
      id: "starters",
      name: "Starters",
      items: [{ id: "veg-soup", name: "Sweet Corn Soup", description: "Classic mild vegetable soup", price: 110, diet: "veg", imageUrl: IMG.noodles }],
    },
    {
      id: "main-course",
      name: "Main Course",
      items: [
        { id: "veg-noodles", name: "Veg Hakka Noodles", description: "Wok-tossed noodles with fresh vegetables", price: 180, diet: "veg", imageUrl: IMG.noodles },
        { id: "chicken-burger", name: "Grilled Chicken Burger", description: "Grilled chicken patty with fresh salad", price: 220, diet: "non-veg", imageUrl: IMG.burger },
        { id: "paneer-butter-masala", name: "Paneer Butter Masala", description: "Creamy tomato-based paneer curry", price: 240, diet: "veg", popular: true, imageUrl: IMG.curry },
        { id: "chicken-biryani", name: "Chicken Biryani", description: "Aromatic chicken biryani with raita", price: 260, diet: "non-veg", popular: true, imageUrl: IMG.biryaniAlt },
      ],
    },
    {
      id: "desserts",
      name: "Desserts",
      items: [{ id: "panna-cotta", name: "Fruit Panna Cotta", description: "Chilled set cream with fresh berries", price: 150, diet: "veg", imageUrl: IMG.dessert }],
    },
    {
      id: "beverages",
      name: "Beverages",
      items: [{ id: "mocktail", name: "Berry Mint Mocktail", description: "Fresh berry and mint cooler", price: 130, diet: "vegan", imageUrl: IMG.mocktail }],
    },
  ];
}

function seafoodMenu(): MenuCategory[] {
  return [
    {
      id: "starters",
      name: "Starters",
      items: [{ id: "prawn-fry", name: "Prawn Fry", description: "Pan-fried prawns with Kerala spices", price: 260, diet: "non-veg", spicy: true, imageUrl: IMG.seafood }],
    },
    {
      id: "main-course",
      name: "Main Course",
      items: [
        { id: "karimeen-pollichathu", name: "Karimeen Pollichathu", description: "Pearl spot fish grilled in banana leaf", price: 420, diet: "non-veg", popular: true, imageUrl: IMG.seafood },
        { id: "fish-curry-meals", name: "Fish Curry Meals", description: "Kerala-style fish curry with rice and sides", price: 280, diet: "non-veg", spicy: true, imageUrl: IMG.curry },
        { id: "veg-thali", name: "Veg Thali", description: "Full vegetarian meal with rice, sambar and sides", price: 170, diet: "veg", imageUrl: IMG.southThali },
      ],
    },
    {
      id: "desserts",
      name: "Desserts",
      items: [{ id: "payasam-sf", name: "Payasam", description: "Traditional Kerala sweet milk pudding", price: 90, diet: "veg", imageUrl: IMG.dessert }],
    },
    {
      id: "beverages",
      name: "Beverages",
      items: [{ id: "fresh-lime-sf", name: "Fresh Lime Soda", description: "Sweet or salted lime soda", price: 70, diet: "vegan", imageUrl: IMG.mocktail }],
    },
  ];
}

function vegThaliMenu(): MenuCategory[] {
  return [
    {
      id: "starters",
      name: "Starters",
      items: [{ id: "vada-veg", name: "Medu Vada (2 pcs)", description: "Crispy lentil fritters with sambar and chutney", price: 70, diet: "veg", imageUrl: IMG.idliThali }],
    },
    {
      id: "main-course",
      name: "Main Course",
      items: [
        { id: "masala-dosa-veg", name: "Masala Dosa", description: "Crispy dosa with spiced potato masala", price: 100, diet: "veg", popular: true, imageUrl: IMG.dosa },
        { id: "sadya-thali-veg", name: "Veg Thali", description: "Full vegetarian meal with rice, sambar and sides", price: 150, diet: "veg", popular: true, imageUrl: IMG.southThali },
      ],
    },
    {
      id: "desserts",
      name: "Desserts",
      items: [{ id: "payasam-veg", name: "Payasam", description: "Traditional Kerala sweet milk pudding", price: 90, diet: "veg", imageUrl: IMG.dessert }],
    },
    {
      id: "beverages",
      name: "Beverages",
      items: [{ id: "filter-coffee-veg", name: "Filter Coffee", description: "South Indian filter coffee", price: 50, diet: "veg", imageUrl: IMG.mocktail }],
    },
  ];
}

function cafeMenu(): MenuCategory[] {
  return [
    {
      id: "starters",
      name: "Light Bites",
      items: [{ id: "veg-sandwich-cafe", name: "Grilled Veg Sandwich", description: "Grilled sandwich with fresh vegetables and cheese", price: 150, diet: "veg", imageUrl: IMG.cozyInterior }],
    },
    {
      id: "main-course",
      name: "Mains",
      items: [
        { id: "pasta-arrabiata-cafe", name: "Pasta Arrabiata", description: "Penne in a spicy tomato sauce", price: 260, diet: "veg", popular: true, imageUrl: IMG.fineDining },
        { id: "club-sandwich-cafe", name: "Club Sandwich", description: "Triple-layer sandwich with egg, chicken and vegetables", price: 230, diet: "non-veg", popular: true, imageUrl: IMG.burger },
      ],
    },
    {
      id: "desserts",
      name: "Bakes & Desserts",
      items: [{ id: "chocolate-brownie-cafe", name: "Chocolate Brownie", description: "Warm brownie served with vanilla ice cream", price: 180, diet: "veg", popular: true, imageUrl: IMG.dessert }],
    },
    {
      id: "beverages",
      name: "Coffee & Beverages",
      items: [{ id: "cappuccino-cafe", name: "Cappuccino", description: "Espresso with steamed milk foam", price: 150, diet: "veg", imageUrl: IMG.mocktail }],
    },
  ];
}

/** Malabar-region (North Kerala) menu — biryani style, parotta curries and
 *  the region's signature halwa. */
function malabarMenu(): MenuCategory[] {
  return [
    {
      id: "starters",
      name: "Starters",
      items: [{ id: "unakka-chemmeen-rb", name: "Unakka Chemmeen Roast", description: "Dry prawns roasted with Malabar spices", price: 240, diet: "non-veg", spicy: true, imageUrl: IMG.seafood }],
    },
    {
      id: "main-course",
      name: "Main Course",
      items: [
        { id: "malabar-biryani-rb", name: "Malabar Chicken Biryani", description: "Short-grain khyma rice biryani, Kozhikode style", price: 280, diet: "non-veg", popular: true, imageUrl: IMG.biryani },
        { id: "beef-fry-malabar-rb", name: "Malabar Beef Fry", description: "Slow-roasted beef with curry leaves and coconut slivers", price: 300, diet: "non-veg", spicy: true, imageUrl: IMG.curry },
        { id: "parotta-curry-rb", name: "Parotta & Chicken Curry", description: "Flaky layered parotta with a spiced chicken curry", price: 220, diet: "non-veg", imageUrl: IMG.parotta },
        { id: "veg-parotta-rb", name: "Parotta & Veg Kurma", description: "Flaky layered parotta with a mild vegetable kurma", price: 160, diet: "veg", imageUrl: IMG.parotta },
      ],
    },
    {
      id: "desserts",
      name: "Desserts",
      items: [{ id: "kozhikodan-halwa-rb", name: "Kozhikodan Halwa", description: "Chewy, translucent Malabar halwa", price: 80, diet: "veg", popular: true, imageUrl: IMG.halwa }],
    },
    {
      id: "beverages",
      name: "Beverages",
      items: [{ id: "sulaimani-tea-rb", name: "Sulaimani Tea", description: "Black tea with lemon and spices", price: 40, diet: "vegan", imageUrl: IMG.mocktail }],
    },
  ];
}

/** Syrian Christian backwater-region menu — duck roast, meen vevichathu and
 *  appam & stew. */
function syrianChristianBookingMenu(): MenuCategory[] {
  return [
    {
      id: "starters",
      name: "Starters",
      items: [{ id: "tapioca-fry-rb", name: "Tapioca (Kappa) Fry", description: "Boiled tapioca tossed with coconut and chilli", price: 130, diet: "veg", imageUrl: IMG.curry }],
    },
    {
      id: "main-course",
      name: "Main Course",
      items: [
        { id: "appam-stew-rb", name: "Appam & Vegetable Stew", description: "Lace-edged rice pancakes with a mild coconut-milk stew", price: 180, diet: "veg", popular: true, imageUrl: IMG.appamStew },
        { id: "duck-roast-rb", name: "Duck Roast", description: "Slow-roasted duck in a dark, spiced coconut masala", price: 380, diet: "non-veg", spicy: true, popular: true, imageUrl: IMG.duckRoast },
        { id: "meen-vevichathu-rb", name: "Meen Vevichathu", description: "Tangy kokum-soured fish curry, backwater style", price: 320, diet: "non-veg", spicy: true, imageUrl: IMG.curry },
      ],
    },
    {
      id: "desserts",
      name: "Desserts",
      items: [{ id: "palada-payasam-rb", name: "Palada Payasam", description: "Rice-flake payasam simmered in milk", price: 110, diet: "veg", imageUrl: IMG.dessert }],
    },
    {
      id: "beverages",
      name: "Beverages",
      items: [{ id: "tender-coconut-rb", name: "Tender Coconut Water", description: "Fresh tender coconut, served chilled", price: 60, diet: "vegan", imageUrl: IMG.mocktail }],
    },
  ];
}

function premiumDiningMenu(): MenuCategory[] {
  return [
    {
      id: "starters",
      name: "Starters",
      items: [{ id: "grilled-prawns-rb", name: "Chilli Garlic Grilled Prawns", description: "Jumbo prawns grilled with chilli-garlic butter", price: 450, diet: "non-veg", imageUrl: IMG.seafood }],
    },
    {
      id: "main-course",
      name: "Main Course",
      items: [
        { id: "lobster-rb", name: "Kerala-Style Lobster", description: "Butter-poached lobster in a light coconut sauce", price: 950, diet: "non-veg", popular: true, imageUrl: IMG.premiumPlating },
        { id: "lamb-shank-rb", name: "Slow-Roast Lamb Shank", description: "Spiced lamb shank braised for six hours", price: 620, diet: "non-veg", popular: true, imageUrl: IMG.curry },
        { id: "truffle-paneer-rb", name: "Truffle Butter Paneer", description: "Cottage cheese in a truffle-infused tomato sauce", price: 480, diet: "veg", imageUrl: IMG.curry },
      ],
    },
    {
      id: "desserts",
      name: "Desserts",
      items: [{ id: "chocolate-fondant-rb", name: "Dark Chocolate Fondant", description: "Warm molten chocolate cake with vanilla ice cream", price: 320, diet: "veg", popular: true, imageUrl: IMG.dessert }],
    },
    {
      id: "beverages",
      name: "Beverages",
      items: [{ id: "mocktail-premium-rb", name: "Signature Mocktail", description: "House-blend fruit and herb mocktail", price: 280, diet: "vegan", imageUrl: IMG.mocktail }],
    },
  ];
}

function bakeryMenu(): MenuCategory[] {
  return [
    {
      id: "starters",
      name: "Light Bites",
      items: [{ id: "croissant-sandwich-rb", name: "Croissant Sandwich", description: "Butter croissant with cheese and herbs", price: 170, diet: "veg", imageUrl: IMG.pastry }],
    },
    {
      id: "main-course",
      name: "Mains",
      items: [
        { id: "avocado-toast-rb", name: "Avocado Toast", description: "Sourdough toast with smashed avocado and chilli flakes", price: 220, diet: "veg", popular: true, imageUrl: IMG.pastry },
        { id: "club-sandwich-rb2", name: "Club Sandwich", description: "Triple-layer sandwich with egg, chicken and vegetables", price: 230, diet: "non-veg", imageUrl: IMG.burger },
      ],
    },
    {
      id: "desserts",
      name: "Bakes & Desserts",
      items: [{ id: "almond-croissant-rb", name: "Almond Croissant", description: "Flaky croissant filled with almond cream", price: 150, diet: "veg", popular: true, imageUrl: IMG.pastry }],
    },
    {
      id: "beverages",
      name: "Coffee & Beverages",
      items: [{ id: "cold-brew-rb", name: "Cold Brew Coffee", description: "Slow-steeped cold brew coffee", price: 160, diet: "vegan", imageUrl: IMG.mocktail }],
    },
  ];
}

/** Toddy-shop style — informal, strongly spiced Kerala non-veg fare. */
function toddyShopBookingMenu(): MenuCategory[] {
  return [
    {
      id: "starters",
      name: "Starters",
      items: [{ id: "kappa-meen-curry-rb", name: "Kappa & Meen Curry", description: "Boiled tapioca served with a fiery fish curry", price: 180, diet: "non-veg", spicy: true, imageUrl: IMG.toddyShop }],
    },
    {
      id: "main-course",
      name: "Main Course",
      items: [
        { id: "duck-roast-toddy-rb", name: "Naadan Duck Roast", description: "Country-style duck roast, dark and heavily spiced", price: 360, diet: "non-veg", spicy: true, popular: true, imageUrl: IMG.duckRoast },
        { id: "pork-ularthiyathu-rb", name: "Pork Ularthiyathu", description: "Dry-roasted pork with black pepper and curry leaves", price: 320, diet: "non-veg", spicy: true, imageUrl: IMG.curry },
      ],
    },
    {
      id: "desserts",
      name: "Desserts",
      items: [{ id: "banana-fritters-rb", name: "Banana Fritters (Pazham Pori)", description: "Ripe banana dipped in batter and fried", price: 70, diet: "veg", imageUrl: IMG.dessert }],
    },
    {
      id: "beverages",
      name: "Beverages",
      items: [{ id: "nannari-sherbet-rb", name: "Nannari Sherbet", description: "Cooling sarsaparilla-root sherbet", price: 60, diet: "vegan", imageUrl: IMG.mocktail }],
    },
  ];
}

// ---------- Six more destinations (lib/more-places.ts) ----------
function moreRestaurants(): Restaurant[] {
  const menu: Record<MenuStyle, () => MenuCategory[]> = { southIndian: southIndianMenu, seafood: seafoodMenu, multiCuisine: multiCuisineMenu, cafe: cafeMenu, veg: vegThaliMenu, syrian: syrianChristianBookingMenu, malabar: malabarMenu };
  const look: Record<MenuStyle, [string, string]> = {
    southIndian: [IMG.southIndianInterior, IMG.dosa],
    seafood: [IMG.seafoodInterior, IMG.seafood],
    multiCuisine: [IMG.cozyInterior, IMG.curry],
    cafe: [IMG.bakeryInterior, IMG.pastry],
    veg: [IMG.southIndianInterior, IMG.southThali],
    syrian: [IMG.cozyInterior, IMG.appamStew],
    malabar: [IMG.cozyInterior, IMG.biryani],
  };
  return MORE_PLACES.flatMap((place) =>
    place.restaurants.map((r, i): Restaurant => ({
      id: `${r.slug}-${place.restaurantFlowId}-rb`,
      destinationId: place.restaurantFlowId,
      name: r.name,
      cuisine: r.cuisine,
      dietType: r.diet,
      priceTier: r.priceTier,
      rating: r.rating,
      reviewCount: r.reviews,
      locationLabel: `${place.name} · ${r.area}`,
      distanceFromCenterKm: r.km,
      amenities: r.amenities,
      description: r.description,
      heroImage: look[r.menu][0],
      galleryImages: [look[r.menu][1]],
      menu: menu[r.menu](),
      popular: i < 2,
    }))
  );
}

export const MOCK_RESTAURANTS: Restaurant[] = [
  {
    id: "saravana-bhavan-munnar",
    destinationId: "munnar",
    name: "Saravana Bhavan",
    cuisine: "South Indian · Vegetarian",
    dietType: "veg",
    priceTier: "₹",
    rating: 4.8,
    reviewCount: 1240,
    locationLabel: "Munnar · 1.2 km from center",
    distanceFromCenterKm: 1.2,
    amenities: ["AC", "Family Seating", "Group Seating"],
    description: "A long-running South Indian vegetarian institution, known for crisp dosas and quick service.",
    heroImage: IMG.southIndianInterior,
    galleryImages: [IMG.dosa, IMG.idliThali],
    menu: southIndianMenu(),
    popular: true,
  },
  {
    id: "hillview-restaurant-munnar",
    destinationId: "munnar",
    name: "Hillview Restaurant",
    cuisine: "Multi-Cuisine",
    dietType: "veg-and-non-veg",
    priceTier: "₹₹",
    rating: 4.5,
    reviewCount: 850,
    locationLabel: "Munnar · Scenic viewpoint",
    distanceFromCenterKm: 3.4,
    amenities: ["Scenic View", "Parking", "Group Seating"],
    description: "A multi-cuisine restaurant overlooking the tea hills, popular for large group lunches.",
    heroImage: IMG.cozyInterior,
    galleryImages: [IMG.curry, IMG.biryaniAlt],
    menu: multiCuisineMenu(),
  },
  {
    id: "copper-castle-munnar",
    destinationId: "munnar",
    name: "Copper Castle",
    cuisine: "Continental",
    dietType: "veg-and-non-veg",
    priceTier: "₹₹₹",
    rating: 4.2,
    reviewCount: 310,
    locationLabel: "Munnar · Town Road",
    distanceFromCenterKm: 2.6,
    amenities: ["AC", "Balcony Seating"],
    description: "A relaxed continental restaurant with balcony seating.",
    heroImage: IMG.cozyInterior,
    galleryImages: [IMG.burger, IMG.noodles],
    menu: multiCuisineMenu(),
  },
  {
    id: "kashi-art-cafe-kochi",
    destinationId: "kochi",
    name: "Kashi Art Cafe",
    cuisine: "Continental, Cafe",
    dietType: "veg-and-non-veg",
    priceTier: "₹₹",
    rating: 4.7,
    reviewCount: 980,
    locationLabel: "Fort Kochi · Heritage zone",
    distanceFromCenterKm: 0.6,
    amenities: ["Art Gallery", "Outdoor Seating"],
    description: "A heritage art-gallery cafe in Fort Kochi, known for its relaxed brunch menu.",
    heroImage: IMG.cozyInterior,
    galleryImages: [IMG.dessert, IMG.mocktail],
    menu: multiCuisineMenu(),
    popular: true,
  },
  {
    id: "ginger-house-kochi",
    destinationId: "kochi",
    name: "Ginger House",
    cuisine: "Kerala · Seafood",
    dietType: "veg-and-non-veg",
    priceTier: "₹₹",
    rating: 4.3,
    reviewCount: 540,
    locationLabel: "Kochi · Backwater-side",
    distanceFromCenterKm: 1.8,
    amenities: ["Scenic View", "Group Seating"],
    description: "A backwater-side restaurant inside a spice-and-antiques market, popular with visitors.",
    heroImage: IMG.fineDining,
    galleryImages: [IMG.seafood, IMG.curry],
    menu: seafoodMenu(),
  },
  {
    id: "paragon-restaurant-kochi",
    destinationId: "kochi",
    name: "Paragon Restaurant",
    cuisine: "Kerala · Seafood",
    dietType: "veg-and-non-veg",
    priceTier: "₹₹",
    rating: 4.4,
    reviewCount: 1120,
    locationLabel: "Kochi · 2.1 km from center",
    distanceFromCenterKm: 2.1,
    amenities: ["AC", "Family Seating", "Group Seating"],
    description: "A well-known Kerala seafood chain, reliable for large groups.",
    heroImage: IMG.southIndianInterior,
    galleryImages: [IMG.biryani, IMG.seafood],
    menu: seafoodMenu(),
    popular: true,
  },
  {
    id: "backwater-kitchen-alappuzha",
    destinationId: "alappuzha",
    name: "Backwater Kitchen",
    cuisine: "Kerala · Seafood",
    dietType: "veg-and-non-veg",
    priceTier: "₹₹",
    rating: 4.6,
    reviewCount: 640,
    locationLabel: "Alappuzha · Canal-side",
    distanceFromCenterKm: 1.8,
    amenities: ["AC", "Group Seating", "Scenic View"],
    description: "Canal-side dining specialising in Kerala seafood and traditional meals.",
    heroImage: IMG.fineDining,
    galleryImages: [IMG.curry, IMG.southThali],
    menu: seafoodMenu(),
  },
  {
    id: "backwater-thali-house-alappuzha",
    destinationId: "alappuzha",
    name: "Backwater Thali House",
    cuisine: "Kerala · South Indian Vegetarian",
    dietType: "veg",
    priceTier: "₹",
    rating: 4.3,
    reviewCount: 215,
    locationLabel: "Alappuzha · 1.4 km from center",
    distanceFromCenterKm: 1.4,
    amenities: ["AC", "Family Seating", "Group Seating"],
    description: "A budget-friendly vegetarian thali house popular with families, a short walk from the jetty.",
    heroImage: IMG.southIndianInterior,
    galleryImages: [IMG.southThali],
    menu: vegThaliMenu(),
  },
  {
    id: "thekkady-hillside-cafe",
    destinationId: "thekkady",
    name: "Thekkady Hillside Cafe",
    cuisine: "Cafe · Continental",
    dietType: "veg-and-non-veg",
    priceTier: "₹₹",
    rating: 4.2,
    reviewCount: 168,
    locationLabel: "Thekkady · Near reserve gate",
    distanceFromCenterKm: 1.5,
    amenities: ["Wi-Fi", "AC", "Outdoor Seating"],
    description: "A relaxed hillside cafe with all-day breakfast and fresh coffee, a short walk from the Periyar reserve gate.",
    heroImage: IMG.cozyInterior,
    galleryImages: [IMG.dessert],
    menu: cafeMenu(),
  },
  {
    id: "spice-route-thekkady",
    destinationId: "thekkady",
    name: "Spice Route Kitchen",
    cuisine: "Kerala · South Indian",
    dietType: "veg-and-non-veg",
    priceTier: "₹",
    rating: 4.4,
    reviewCount: 420,
    locationLabel: "Thekkady · 0.9 km from center",
    distanceFromCenterKm: 0.9,
    amenities: ["AC", "Family Seating", "Group Seating"],
    description: "A plantation-side kitchen serving home-style Kerala meals.",
    heroImage: IMG.southIndianInterior,
    galleryImages: [IMG.biryani, IMG.idliThali],
    menu: southIndianMenu(),
  },
  {
    id: "hotel-sri-nivas-wayanad",
    destinationId: "wayanad",
    name: "Hotel Sri Nivas",
    cuisine: "South Indian · Vegetarian",
    dietType: "veg",
    priceTier: "₹",
    rating: 4.3,
    reviewCount: 380,
    locationLabel: "Wayanad · 1.5 km from center",
    distanceFromCenterKm: 1.5,
    amenities: ["Family Seating"],
    description: "A no-frills vegetarian favourite for a quick, reliable meal.",
    heroImage: IMG.southIndianInterior,
    galleryImages: [IMG.dosa],
    menu: southIndianMenu(),
  },
  {
    id: "canopy-multicuisine-wayanad",
    destinationId: "wayanad",
    name: "Canopy Multi-Cuisine",
    cuisine: "Multi-Cuisine",
    dietType: "veg-and-non-veg",
    priceTier: "₹₹",
    rating: 4.0,
    reviewCount: 190,
    locationLabel: "Wayanad · Forest edge",
    distanceFromCenterKm: 4.0,
    amenities: ["AC", "Parking", "Group Seating"],
    description: "A forest-edge restaurant with a broad menu, comfortable for mixed-preference groups.",
    heroImage: IMG.cozyInterior,
    galleryImages: [IMG.burger, IMG.biryaniAlt],
    menu: multiCuisineMenu(),
  },
  {
    id: "lighthouse-cafe-kovalam",
    destinationId: "kovalam",
    name: "Lighthouse Cafe",
    cuisine: "Continental · Seafood",
    dietType: "veg-and-non-veg",
    priceTier: "₹₹",
    rating: 4.5,
    reviewCount: 705,
    locationLabel: "Kovalam · Beachfront",
    distanceFromCenterKm: 0.4,
    amenities: ["Beachfront", "AC", "Group Seating"],
    description: "A beachfront cafe with sea views, serving continental favourites alongside local seafood.",
    heroImage: IMG.fineDining,
    galleryImages: [IMG.burger, IMG.mocktail],
    menu: multiCuisineMenu(),
    popular: true,
  },
  {
    id: "malabar-junction-kovalam",
    destinationId: "kovalam",
    name: "Malabar Junction",
    cuisine: "Kerala · South Indian",
    dietType: "veg-and-non-veg",
    priceTier: "₹",
    rating: 4.3,
    reviewCount: 460,
    locationLabel: "Kovalam · 1.1 km from center",
    distanceFromCenterKm: 1.1,
    amenities: ["AC", "Family Seating", "Group Seating"],
    description: "A dependable Kerala kitchen with a menu built for feeding groups quickly.",
    heroImage: IMG.southIndianInterior,
    galleryImages: [IMG.southThali, IMG.biryani],
    menu: southIndianMenu(),
  },

  // ---------- Munnar (expanded) ----------
  { id: "cardamom-county-munnar-rb", destinationId: "munnar", name: "Cardamom County Kitchen", cuisine: "Kerala", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.5, reviewCount: 312, locationLabel: "Munnar · Pothamedu", distanceFromCenterKm: 2.1, amenities: ["Scenic View", "AC"], description: "A plantation-view restaurant serving home-style Kerala meals.", heroImage: IMG.cozyInterior, galleryImages: [IMG.curry], menu: southIndianMenu() },
  { id: "tea-valley-bistro-munnar-rb", destinationId: "munnar", name: "Tea Valley Bistro", cuisine: "Continental · Cafe", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.6, reviewCount: 410, locationLabel: "Munnar · Top Station Road", distanceFromCenterKm: 5.0, amenities: ["Scenic View", "Wi-Fi"], description: "A glass-fronted bistro overlooking the tea valley.", heroImage: IMG.bakeryInterior, galleryImages: [IMG.pastry], menu: bakeryMenu(), popular: true },
  { id: "estate-bungalow-dining-munnar-rb", destinationId: "munnar", name: "Estate Bungalow Dining", cuisine: "Kerala · Fine Dining", dietType: "veg-and-non-veg", priceTier: "₹₹₹", rating: 4.7, reviewCount: 156, locationLabel: "Munnar · Old Munnar", distanceFromCenterKm: 3.8, amenities: ["AC", "Heritage Setting"], description: "Fine dining inside a restored colonial-era tea bungalow.", heroImage: IMG.premiumPlating, galleryImages: [IMG.premiumPlating], menu: premiumDiningMenu() },
  { id: "cloud9-rooftop-munnar-rb", destinationId: "munnar", name: "Cloud 9 Rooftop", cuisine: "Multi-Cuisine · Rooftop", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.5, reviewCount: 302, locationLabel: "Munnar · Hillside Road", distanceFromCenterKm: 1.9, amenities: ["Scenic View", "Rooftop Seating"], description: "A rooftop restaurant with panoramic hill views.", heroImage: IMG.cozyInterior, galleryImages: [IMG.biryaniAlt], menu: multiCuisineMenu() },
  { id: "misty-hills-toddy-munnar-rb", destinationId: "munnar", name: "Misty Hills Toddy Shop", cuisine: "Kerala · Toddy Shop Style", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.3, reviewCount: 186, locationLabel: "Munnar · Pallivasal Road", distanceFromCenterKm: 6.2, amenities: ["Outdoor Seating"], description: "A rustic toddy-shop-style kitchen with strongly spiced duck and pork.", heroImage: IMG.toddyShop, galleryImages: [IMG.duckRoast], menu: toddyShopBookingMenu() },
  { id: "highland-thali-munnar-rb", destinationId: "munnar", name: "Highland Thali House", cuisine: "South Indian · Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.3, reviewCount: 265, locationLabel: "Munnar · Bus Stand Road", distanceFromCenterKm: 0.5, amenities: ["Family Seating"], description: "An unpretentious thali house serving generous vegetarian meals.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.southThali], menu: vegThaliMenu() },
  { id: "morning-mist-tiffin-munnar-rb", destinationId: "munnar", name: "Morning Mist Tiffin Room", cuisine: "South Indian", dietType: "veg", priceTier: "₹", rating: 4.4, reviewCount: 340, locationLabel: "Munnar · Town Center", distanceFromCenterKm: 0.3, amenities: ["Family Seating"], description: "An early-opening tiffin room for sunrise tour groups.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.dosa], menu: southIndianMenu() },

  // ---------- Thekkady (expanded) ----------
  { id: "plantation-trail-thekkady-rb", destinationId: "thekkady", name: "Plantation Trail Kitchen", cuisine: "Kerala", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.4, reviewCount: 230, locationLabel: "Thekkady · Kumily Road", distanceFromCenterKm: 1.8, amenities: ["Scenic View", "AC"], description: "A spice-plantation-side kitchen serving home-style Kerala meals.", heroImage: IMG.cozyInterior, galleryImages: [IMG.curry], menu: southIndianMenu() },
  { id: "periyar-grill-house-thekkady-rb", destinationId: "thekkady", name: "Periyar Grill House", cuisine: "Multi-Cuisine · Grill", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.2, reviewCount: 198, locationLabel: "Thekkady · Near reserve gate", distanceFromCenterKm: 1.2, amenities: ["AC", "Outdoor Seating"], description: "A grill-focused multi-cuisine restaurant near the reserve entrance.", heroImage: IMG.cozyInterior, galleryImages: [IMG.burger], menu: multiCuisineMenu() },
  { id: "spice-estate-fine-dining-thekkady-rb", destinationId: "thekkady", name: "Spice Estate Fine Dining", cuisine: "Kerala · Fine Dining", dietType: "veg-and-non-veg", priceTier: "₹₹₹", rating: 4.6, reviewCount: 98, locationLabel: "Thekkady · Estate Road", distanceFromCenterKm: 3.3, amenities: ["AC", "Scenic View"], description: "Fine dining inside a working spice estate.", heroImage: IMG.premiumPlating, galleryImages: [IMG.premiumPlating], menu: premiumDiningMenu(), popular: true },
  { id: "cardamom-hills-thali-thekkady-rb", destinationId: "thekkady", name: "Cardamom Hills Thali House", cuisine: "South Indian · Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.3, reviewCount: 180, locationLabel: "Thekkady · Town Center", distanceFromCenterKm: 0.5, amenities: ["Family Seating"], description: "An unfussy vegetarian thali house popular with safari groups.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.southThali], menu: vegThaliMenu() },
  { id: "jungle-view-tiffin-thekkady-rb", destinationId: "thekkady", name: "Jungle View Tiffin Room", cuisine: "South Indian", dietType: "veg", priceTier: "₹", rating: 4.2, reviewCount: 160, locationLabel: "Thekkady · Reserve Road", distanceFromCenterKm: 1.1, amenities: ["Family Seating"], description: "An early-morning tiffin room for jungle-safari groups.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.dosa], menu: southIndianMenu() },

  // ---------- Kovalam (expanded) ----------
  { id: "neptune-seafood-kovalam-rb", destinationId: "kovalam", name: "Neptune Seafood Shack", cuisine: "Kerala · Seafood", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.6, reviewCount: 520, locationLabel: "Kovalam · Lighthouse Beach", distanceFromCenterKm: 0.2, amenities: ["Beachfront", "Scenic View"], description: "A beachfront seafood shack letting guests pick the day's catch.", heroImage: IMG.seafoodInterior, galleryImages: [IMG.seafood], menu: seafoodMenu(), popular: true },
  { id: "lighthouse-fine-dining-kovalam-rb", destinationId: "kovalam", name: "Lighthouse Fine Dining", cuisine: "Continental · Fine Dining", dietType: "veg-and-non-veg", priceTier: "₹₹₹", rating: 4.7, reviewCount: 190, locationLabel: "Kovalam · Lighthouse Beach", distanceFromCenterKm: 0.3, amenities: ["Beachfront", "AC"], description: "An upscale beachfront restaurant beneath the Kovalam lighthouse.", heroImage: IMG.premiumPlating, galleryImages: [IMG.premiumPlating], menu: premiumDiningMenu() },
  { id: "sunset-point-cafe-kovalam-rb", destinationId: "kovalam", name: "Sunset Point Cafe", cuisine: "Cafe · Continental", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.4, reviewCount: 410, locationLabel: "Kovalam · Hawah Beach", distanceFromCenterKm: 0.5, amenities: ["Beachfront", "Wi-Fi"], description: "A beachfront cafe popular for sunset views and all-day breakfast.", heroImage: IMG.bakeryInterior, galleryImages: [IMG.pastry], menu: bakeryMenu() },
  { id: "coconut-grove-thali-kovalam-rb", destinationId: "kovalam", name: "Coconut Grove Thali House", cuisine: "South Indian · Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.3, reviewCount: 260, locationLabel: "Kovalam · Vizhinjam Road", distanceFromCenterKm: 2.0, amenities: ["Family Seating"], description: "A straightforward vegetarian thali house near the beach.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.southThali], menu: vegThaliMenu() },
  { id: "halcyon-castle-dining-kovalam-rb", destinationId: "kovalam", name: "Halcyon Castle Dining", cuisine: "Kerala · Seafood", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.5, reviewCount: 300, locationLabel: "Kovalam · Grove Beach", distanceFromCenterKm: 1.0, amenities: ["Beachfront", "AC"], description: "A heritage-building restaurant known for its crab roast.", heroImage: IMG.seafoodInterior, galleryImages: [IMG.seafood], menu: seafoodMenu() },

  // ---------- Alappuzha (expanded) ----------
  { id: "houseboat-galley-alappuzha-rb", destinationId: "alappuzha", name: "Houseboat Galley Kitchen", cuisine: "Kerala · Seafood", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.6, reviewCount: 388, locationLabel: "Alappuzha · Finishing Point", distanceFromCenterKm: 1.0, amenities: ["Scenic View", "AC"], description: "A canal-front kitchen specialising in backwater seafood.", heroImage: IMG.seafoodInterior, galleryImages: [IMG.seafood], menu: seafoodMenu(), popular: true },
  { id: "punnamada-sadya-alappuzha-rb", destinationId: "alappuzha", name: "Punnamada Sadya House", cuisine: "Kerala · Syrian Christian", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.5, reviewCount: 265, locationLabel: "Alappuzha · Punnamada", distanceFromCenterKm: 2.4, amenities: ["AC"], description: "Classic backwater-region Syrian Christian cooking.", heroImage: IMG.appamStew, galleryImages: [IMG.duckRoast], menu: syrianChristianBookingMenu() },
  { id: "beach-road-cafe-alappuzha-rb", destinationId: "alappuzha", name: "Beach Road Cafe", cuisine: "Cafe · Continental", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.3, reviewCount: 210, locationLabel: "Alappuzha · Beach Road", distanceFromCenterKm: 2.0, amenities: ["Wi-Fi"], description: "A laid-back beachside cafe serving all-day breakfast.", heroImage: IMG.bakeryInterior, galleryImages: [IMG.pastry], menu: bakeryMenu() },
  { id: "vembanad-toddy-alappuzha-rb", destinationId: "alappuzha", name: "Vembanad Toddy Shop", cuisine: "Kerala · Toddy Shop Style", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.4, reviewCount: 240, locationLabel: "Alappuzha · Thumboli", distanceFromCenterKm: 3.5, amenities: ["Outdoor Seating"], description: "A lakeside toddy-shop-style kitchen known for its duck roast.", heroImage: IMG.toddyShop, galleryImages: [IMG.duckRoast], menu: toddyShopBookingMenu() },
  { id: "ambassador-fine-dining-alappuzha-rb", destinationId: "alappuzha", name: "Ambassador Fine Dining", cuisine: "Kerala · Fine Dining", dietType: "veg-and-non-veg", priceTier: "₹₹₹", rating: 4.6, reviewCount: 120, locationLabel: "Alappuzha · Thathampally", distanceFromCenterKm: 1.5, amenities: ["AC", "Scenic View"], description: "An upscale backwater-view restaurant.", heroImage: IMG.premiumPlating, galleryImages: [IMG.premiumPlating], menu: premiumDiningMenu() },

  // ---------- Wayanad (expanded) ----------
  { id: "wild-edge-grill-wayanad-rb", destinationId: "wayanad", name: "Wild Edge Grill", cuisine: "Multi-Cuisine · Grill", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.4, reviewCount: 210, locationLabel: "Wayanad · Lakkidi Road", distanceFromCenterKm: 6.0, amenities: ["Scenic View", "AC"], description: "A forest-edge grill restaurant with a bonfire area.", heroImage: IMG.premiumPlating, galleryImages: [IMG.curry], menu: premiumDiningMenu() },
  { id: "bamboo-grove-cafe-wayanad-rb", destinationId: "wayanad", name: "Bamboo Grove Cafe", cuisine: "Cafe · Continental", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.3, reviewCount: 188, locationLabel: "Wayanad · Vythiri Road", distanceFromCenterKm: 3.5, amenities: ["Wi-Fi"], description: "A bamboo-grove cafe serving fresh bakes to trekking groups.", heroImage: IMG.bakeryInterior, galleryImages: [IMG.pastry], menu: bakeryMenu(), popular: true },
  { id: "misty-valley-thali-wayanad-rb", destinationId: "wayanad", name: "Misty Valley Thali House", cuisine: "South Indian · Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.3, reviewCount: 210, locationLabel: "Wayanad · Kalpetta", distanceFromCenterKm: 2.0, amenities: ["Family Seating"], description: "A reliable vegetarian thali house in the main town.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.southThali], menu: vegThaliMenu() },
  { id: "banasura-toddy-wayanad-rb", destinationId: "wayanad", name: "Banasura Toddy Shop", cuisine: "Kerala · Toddy Shop Style", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.1, reviewCount: 120, locationLabel: "Wayanad · Padinharethara", distanceFromCenterKm: 10.0, amenities: ["Outdoor Seating"], description: "A rustic toddy-shop-style kitchen near the Banasura dam.", heroImage: IMG.toddyShop, galleryImages: [IMG.duckRoast], menu: toddyShopBookingMenu() },
  { id: "wayanad-heritage-dining-rb", destinationId: "wayanad", name: "Wayanad Heritage Dining", cuisine: "Kerala · Fine Dining", dietType: "veg-and-non-veg", priceTier: "₹₹₹", rating: 4.5, reviewCount: 88, locationLabel: "Wayanad · Ambalavayal", distanceFromCenterKm: 12.0, amenities: ["AC", "Scenic View"], description: "An upscale restaurant near the heritage museum.", heroImage: IMG.premiumPlating, galleryImages: [IMG.premiumPlating], menu: premiumDiningMenu() },

  // ---------- Kochi (expanded) ----------
  { id: "fusion-bay-kochi-rb", destinationId: "kochi", name: "Fusion Bay", cuisine: "Pan-Asian · Continental", dietType: "veg-and-non-veg", priceTier: "₹₹₹", rating: 4.6, reviewCount: 340, locationLabel: "Kochi · Marine Drive", distanceFromCenterKm: 1.0, amenities: ["AC", "Scenic View"], description: "A waterfront fine-dining spot blending Pan-Asian plates with Kerala seafood.", heroImage: IMG.premiumPlating, galleryImages: [IMG.seafood], menu: premiumDiningMenu(), popular: true },
  { id: "toddy-palace-kochi-rb", destinationId: "kochi", name: "Toddy Palace", cuisine: "Kerala · Toddy Shop Style", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.4, reviewCount: 505, locationLabel: "Kochi · Thevara", distanceFromCenterKm: 4.2, amenities: ["Group Seating"], description: "An informal, heavily-spiced Kerala kitchen in traditional toddy-shop style.", heroImage: IMG.toddyShop, galleryImages: [IMG.duckRoast], menu: toddyShopBookingMenu() },
  { id: "harbor-view-cafe-kochi-rb", destinationId: "kochi", name: "Harbor View Cafe", cuisine: "Cafe · Bakery", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.3, reviewCount: 266, locationLabel: "Kochi · Vypin waterfront", distanceFromCenterKm: 2.9, amenities: ["Wi-Fi", "Scenic View"], description: "A harbor-facing bakery-cafe with fresh pastries.", heroImage: IMG.bakeryInterior, galleryImages: [IMG.pastry], menu: bakeryMenu() },
  { id: "moplah-kitchen-kochi-rb", destinationId: "kochi", name: "Moplah Kitchen", cuisine: "Malabar", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.6, reviewCount: 410, locationLabel: "Kochi · Kaloor", distanceFromCenterKm: 3.6, amenities: ["AC", "Group Seating"], description: "A Malabar-cuisine kitchen known for its biryani and halwa.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.biryani], menu: malabarMenu() },
  { id: "vembanad-sadya-kochi-rb", destinationId: "kochi", name: "Vembanad Sadya House", cuisine: "Kerala · Syrian Christian", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.5, reviewCount: 298, locationLabel: "Kochi · Edappally", distanceFromCenterKm: 5.4, amenities: ["AC"], description: "Backwater-style Syrian Christian cooking in the heart of Kochi.", heroImage: IMG.appamStew, galleryImages: [IMG.duckRoast], menu: syrianChristianBookingMenu() },
  { id: "budget-tiffin-kochi-rb", destinationId: "kochi", name: "Thattukada Tiffin Center", cuisine: "South Indian · Street Food", dietType: "veg-and-non-veg", priceTier: "₹", rating: 4.2, reviewCount: 540, locationLabel: "Kochi · Ernakulam South", distanceFromCenterKm: 1.9, amenities: ["Group Seating"], description: "A bustling street-food style tiffin center.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.dosa], menu: southIndianMenu() },
  { id: "family-feast-kochi-rb", destinationId: "kochi", name: "Family Feast Multi-Cuisine", cuisine: "Multi-Cuisine", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.3, reviewCount: 275, locationLabel: "Kochi · Vyttila", distanceFromCenterKm: 6.1, amenities: ["AC", "Family Seating"], description: "A large family restaurant built for travel groups.", heroImage: IMG.cozyInterior, galleryImages: [IMG.biryaniAlt], menu: multiCuisineMenu() },

  // ---------- Kollam ----------
  { id: "ashtamudi-backwater-kitchen-kollam-rb", destinationId: "kollam", name: "Ashtamudi Backwater Kitchen", cuisine: "Kerala · Seafood", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.4, reviewCount: 210, locationLabel: "Kollam · Ashtamudi Lake", distanceFromCenterKm: 1.5, amenities: ["Scenic View", "AC"], description: "A lakeside kitchen overlooking Ashtamudi's houseboat jetty.", heroImage: IMG.seafoodInterior, galleryImages: [IMG.seafood], menu: seafoodMenu() },
  { id: "cashew-town-thali-kollam-rb", destinationId: "kollam", name: "Cashew Town Thali House", cuisine: "South Indian · Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.2, reviewCount: 160, locationLabel: "Kollam · Chinnakada", distanceFromCenterKm: 0.8, amenities: ["Family Seating"], description: "A straightforward vegetarian thali house in the main street.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.southThali], menu: vegThaliMenu() },
  { id: "quilon-toddy-house-kollam-rb", destinationId: "kollam", name: "Quilon Toddy House", cuisine: "Kerala · Toddy Shop Style", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.3, reviewCount: 140, locationLabel: "Kollam · Thangassery", distanceFromCenterKm: 3.5, amenities: ["Outdoor Seating"], description: "A traditional toddy-shop-style kitchen near the lighthouse.", heroImage: IMG.toddyShop, galleryImages: [IMG.duckRoast], menu: toddyShopBookingMenu() },
  { id: "coir-coast-cafe-kollam-rb", destinationId: "kollam", name: "Coir Coast Cafe", cuisine: "Cafe", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.1, reviewCount: 98, locationLabel: "Kollam · Beach Road", distanceFromCenterKm: 2.2, amenities: ["Wi-Fi"], description: "A small coastal cafe near Kollam beach.", heroImage: IMG.bakeryInterior, galleryImages: [IMG.pastry], menu: bakeryMenu() },

  // ---------- Kumarakom ----------
  { id: "lakeside-sanctuary-dining-kumarakom-rb", destinationId: "kumarakom", name: "Lakeside Sanctuary Dining", cuisine: "Kerala · Syrian Christian", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.6, reviewCount: 240, locationLabel: "Kumarakom · Bird Sanctuary Road", distanceFromCenterKm: 1.0, amenities: ["Scenic View", "AC"], description: "A lakeside restaurant near the bird sanctuary.", heroImage: IMG.appamStew, galleryImages: [IMG.duckRoast], menu: syrianChristianBookingMenu(), popular: true },
  { id: "vembanad-view-seafood-kumarakom-rb", destinationId: "kumarakom", name: "Vembanad View Seafood", cuisine: "Kerala · Seafood", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.5, reviewCount: 198, locationLabel: "Kumarakom · Lake Road", distanceFromCenterKm: 1.8, amenities: ["Scenic View", "AC"], description: "A seafood restaurant with wraparound lake views.", heroImage: IMG.seafoodInterior, galleryImages: [IMG.seafood], menu: seafoodMenu() },
  { id: "pathiramanal-thali-kumarakom-rb", destinationId: "kumarakom", name: "Pathiramanal Thali House", cuisine: "South Indian · Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.2, reviewCount: 110, locationLabel: "Kumarakom · Village Road", distanceFromCenterKm: 2.5, amenities: ["Family Seating"], description: "A village thali house near the backwater resorts.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.southThali], menu: vegThaliMenu() },
  { id: "resort-row-fine-dining-kumarakom-rb", destinationId: "kumarakom", name: "Resort Row Fine Dining", cuisine: "Kerala · Fine Dining", dietType: "veg-and-non-veg", priceTier: "₹₹₹", rating: 4.7, reviewCount: 85, locationLabel: "Kumarakom · Resort Strip", distanceFromCenterKm: 1.2, amenities: ["AC", "Scenic View"], description: "An upscale restaurant plating elevated backwater cuisine.", heroImage: IMG.premiumPlating, galleryImages: [IMG.premiumPlating], menu: premiumDiningMenu() },

  // ---------- Palakkad ----------
  { id: "malampuzha-garden-kitchen-palakkad-rb", destinationId: "palakkad", name: "Malampuzha Garden Kitchen", cuisine: "South Indian", dietType: "veg-and-non-veg", priceTier: "₹", rating: 4.3, reviewCount: 180, locationLabel: "Palakkad · Malampuzha", distanceFromCenterKm: 1.0, amenities: ["Scenic View", "Family Seating"], description: "A garden-adjacent kitchen near the Malampuzha dam.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.dosa], menu: southIndianMenu() },
  { id: "fort-town-multicuisine-palakkad-rb", destinationId: "palakkad", name: "Fort Town Multi-Cuisine", cuisine: "Multi-Cuisine", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.1, reviewCount: 140, locationLabel: "Palakkad · Fort Maidan", distanceFromCenterKm: 0.6, amenities: ["AC"], description: "A multi-cuisine restaurant near Palakkad Fort.", heroImage: IMG.cozyInterior, galleryImages: [IMG.noodles], menu: multiCuisineMenu() },
  { id: "agraharam-veg-palakkad-rb", destinationId: "palakkad", name: "Agraharam Vegetarian", cuisine: "South Indian · Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.4, reviewCount: 220, locationLabel: "Palakkad · Agraharam Street", distanceFromCenterKm: 1.4, amenities: ["Family Seating"], description: "A traditional Palakkad Iyer-style vegetarian kitchen.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.idliThali], menu: vegThaliMenu() },

  // ---------- Nilambur ----------
  { id: "teak-town-kitchen-nilambur-rb", destinationId: "nilambur", name: "Teak Town Kitchen", cuisine: "Malabar", dietType: "veg-and-non-veg", priceTier: "₹", rating: 4.2, reviewCount: 110, locationLabel: "Nilambur · Town Center", distanceFromCenterKm: 0.5, amenities: ["Family Seating"], description: "A Malabar-cuisine kitchen near the teak museum.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.biryani], menu: malabarMenu() },
  { id: "forest-edge-tiffin-nilambur-rb", destinationId: "nilambur", name: "Forest Edge Tiffin Room", cuisine: "South Indian", dietType: "veg", priceTier: "₹", rating: 4.1, reviewCount: 90, locationLabel: "Nilambur · Forest Road", distanceFromCenterKm: 2.0, amenities: ["Family Seating"], description: "A simple tiffin room near the forest plantations.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.dosa], menu: southIndianMenu() },
  { id: "riverside-multicuisine-nilambur-rb", destinationId: "nilambur", name: "Riverside Multi-Cuisine", cuisine: "Multi-Cuisine", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.0, reviewCount: 70, locationLabel: "Nilambur · Chaliyar Riverside", distanceFromCenterKm: 1.5, amenities: ["Scenic View"], description: "A riverside restaurant on the banks of the Chaliyar.", heroImage: IMG.cozyInterior, galleryImages: [IMG.noodles], menu: multiCuisineMenu() },

  // ---------- Kozhikode ----------
  { id: "zain-malabar-biryani-kozhikode-rb", destinationId: "kozhikode", name: "Zain's Malabar Biryani", cuisine: "Malabar", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.7, reviewCount: 980, locationLabel: "Kozhikode · Mittai Theruvu", distanceFromCenterKm: 0.8, amenities: ["AC", "Group Seating"], description: "A Kozhikode institution for Malabar biryani.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.biryani, IMG.halwa], menu: malabarMenu(), popular: true },
  { id: "beypore-seafood-kozhikode-rb", destinationId: "kozhikode", name: "Beypore Seafood Kitchen", cuisine: "Kerala · Seafood", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.5, reviewCount: 420, locationLabel: "Kozhikode · Beypore Harbour", distanceFromCenterKm: 10.0, amenities: ["Scenic View", "AC"], description: "A harbour-side kitchen serving the day's catch Malabar style.", heroImage: IMG.seafoodInterior, galleryImages: [IMG.seafood], menu: seafoodMenu() },
  { id: "kappad-beach-cafe-kozhikode-rb", destinationId: "kozhikode", name: "Kappad Beach Cafe", cuisine: "Cafe", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.3, reviewCount: 215, locationLabel: "Kozhikode · Kappad Beach", distanceFromCenterKm: 16.0, amenities: ["Beachfront", "Wi-Fi"], description: "A beachfront cafe near Vasco da Gama's landing site.", heroImage: IMG.bakeryInterior, galleryImages: [IMG.pastry], menu: bakeryMenu() },
  { id: "old-bazaar-grill-kozhikode-rb", destinationId: "kozhikode", name: "Old Bazaar Grill", cuisine: "Malabar · Grill", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.4, reviewCount: 300, locationLabel: "Kozhikode · SM Street", distanceFromCenterKm: 0.6, amenities: ["AC", "Group Seating"], description: "A bazaar-street grill known for Malabar beef fry and parotta.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.parotta], menu: malabarMenu() },

  // ---------- Kannur ----------
  { id: "fort-angelo-dining-kannur-rb", destinationId: "kannur", name: "Fort Angelo Dining", cuisine: "Kerala · Seafood", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.4, reviewCount: 220, locationLabel: "Kannur · Near St. Angelo Fort", distanceFromCenterKm: 0.5, amenities: ["Scenic View", "AC"], description: "A seafood restaurant steps from St. Angelo Fort.", heroImage: IMG.seafoodInterior, galleryImages: [IMG.seafood], menu: seafoodMenu() },
  { id: "handloom-town-biryani-kannur-rb", destinationId: "kannur", name: "Handloom Town Biryani", cuisine: "Malabar", dietType: "veg-and-non-veg", priceTier: "₹", rating: 4.5, reviewCount: 340, locationLabel: "Kannur · Thalassery Road", distanceFromCenterKm: 3.0, amenities: ["AC", "Group Seating"], description: "A Malabar biryani specialist on the Thalassery road.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.biryani], menu: malabarMenu(), popular: true },
  { id: "payyambalam-beach-cafe-kannur-rb", destinationId: "kannur", name: "Payyambalam Beach Cafe", cuisine: "Cafe", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.2, reviewCount: 160, locationLabel: "Kannur · Payyambalam Beach", distanceFromCenterKm: 2.0, amenities: ["Beachfront"], description: "A beachfront cafe overlooking Payyambalam Beach.", heroImage: IMG.bakeryInterior, galleryImages: [IMG.pastry], menu: bakeryMenu() },
  { id: "weavers-thali-kannur-rb", destinationId: "kannur", name: "Weavers Thali House", cuisine: "South Indian · Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.1, reviewCount: 130, locationLabel: "Kannur · Town Center", distanceFromCenterKm: 0.4, amenities: ["Family Seating"], description: "A no-frills vegetarian thali house in the weaving quarter.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.southThali], menu: vegThaliMenu() },

  // ---------- Kasaragod (Bekal) ----------
  { id: "bekal-fort-seafood-rb", destinationId: "kasaragod", name: "Bekal Fort Seafood", cuisine: "Kerala · Seafood", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.5, reviewCount: 240, locationLabel: "Bekal · Fort Road", distanceFromCenterKm: 0.6, amenities: ["Scenic View", "AC"], description: "A seafood restaurant with sea-facing views of the fort.", heroImage: IMG.seafoodInterior, galleryImages: [IMG.seafood], menu: seafoodMenu(), popular: true },
  { id: "kasaragod-malabar-kitchen-rb", destinationId: "kasaragod", name: "Kasaragod Malabar Kitchen", cuisine: "Malabar", dietType: "veg-and-non-veg", priceTier: "₹", rating: 4.3, reviewCount: 160, locationLabel: "Bekal · Pallikere Road", distanceFromCenterKm: 2.5, amenities: ["AC", "Family Seating"], description: "A far-north Malabar kitchen serving biryani and parotta curries.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.biryani], menu: malabarMenu() },
  { id: "kappil-beach-cafe-kasaragod-rb", destinationId: "kasaragod", name: "Kappil Beach Cafe", cuisine: "Cafe", dietType: "veg-and-non-veg", priceTier: "₹₹", rating: 4.2, reviewCount: 110, locationLabel: "Bekal · Kappil Beach", distanceFromCenterKm: 6.0, amenities: ["Beachfront"], description: "A quiet beachfront cafe at Kappil Beach.", heroImage: IMG.bakeryInterior, galleryImages: [IMG.pastry], menu: bakeryMenu() },
  { id: "anandashram-veg-kasaragod-rb", destinationId: "kasaragod", name: "Anandashram Vegetarian", cuisine: "South Indian · Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.1, reviewCount: 95, locationLabel: "Bekal · Near Anandashram", distanceFromCenterKm: 3.0, amenities: ["Family Seating"], description: "A simple vegetarian kitchen near the Anandashram.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.southThali], menu: vegThaliMenu() },

  // ---------- Sabarimala ----------
  { id: "sannidhanam-annadanam-sabarimala-rb", destinationId: "sabarimala", name: "Sannidhanam Annadanam Hall (Demo)", cuisine: "Kerala · Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.2, reviewCount: 210, locationLabel: "Sabarimala · Near Sannidhanam", distanceFromCenterKm: 0.3, amenities: ["Group Seating", "Large Groups"], description: "Demo catalog entry — vegetarian catering for large pilgrim groups.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.southThali], menu: vegThaliMenu() },
  { id: "pamba-riverside-canteen-rb", destinationId: "sabarimala", name: "Pamba Riverside Canteen (Demo)", cuisine: "Kerala · Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.0, reviewCount: 96, locationLabel: "Pamba base camp", distanceFromCenterKm: 4.5, amenities: ["Group Seating"], description: "Demo catalog entry — basic vegetarian meals at the Pamba base camp.", heroImage: IMG.cozyInterior, galleryImages: [], menu: vegThaliMenu() },

  // ---------- Guruvayur ----------
  { id: "guruvayur-annapoorna-bhavan-rb", destinationId: "guruvayur", name: "Annapoorna Bhavan (Demo)", cuisine: "Kerala · South Indian Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.4, reviewCount: 312, locationLabel: "Guruvayur · 0.5 km from temple", distanceFromCenterKm: 0.5, amenities: ["AC", "Group Seating"], description: "Demo catalog entry — a temple-town vegetarian restaurant.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.southThali], menu: vegThaliMenu() },
  { id: "krishna-nivas-dining-guruvayur-rb", destinationId: "guruvayur", name: "Krishna Nivas Dining Hall (Demo)", cuisine: "Kerala · Vegetarian", dietType: "veg", priceTier: "₹₹", rating: 4.1, reviewCount: 148, locationLabel: "Guruvayur · 1.2 km from temple", distanceFromCenterKm: 1.2, amenities: ["AC", "Group Seating"], description: "Demo catalog entry — a group-friendly dining hall near the temple.", heroImage: IMG.cozyInterior, galleryImages: [], menu: vegThaliMenu() },

  // ---------- Erumeli ----------
  { id: "erumeli-trailhead-canteen-rb", destinationId: "erumeli", name: "Erumeli Trailhead Canteen (Demo)", cuisine: "Kerala · Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.0, reviewCount: 74, locationLabel: "Erumeli · Near Vavar Palli", distanceFromCenterKm: 0.8, amenities: ["Group Seating"], description: "Demo catalog entry — simple vegetarian meals for pilgrim groups.", heroImage: IMG.southIndianInterior, galleryImages: [], menu: vegThaliMenu() },

  // ---------- Chottanikkara ----------
  { id: "chottanikkara-devi-bhavan-rb", destinationId: "chottanikkara", name: "Devi Bhavan Restaurant (Demo)", cuisine: "Kerala · South Indian Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.2, reviewCount: 133, locationLabel: "Chottanikkara · 0.4 km from temple", distanceFromCenterKm: 0.4, amenities: ["Group Seating", "Family Seating"], description: "Demo catalog entry — a family-run vegetarian restaurant near the temple.", heroImage: IMG.southIndianInterior, galleryImages: [IMG.southThali], menu: vegThaliMenu() },

  // ---------- Ambalapuzha ----------
  { id: "ambalapuzha-palpayasam-residency-rb", destinationId: "ambalapuzha", name: "Palpayasam Residency Dining (Demo)", cuisine: "Kerala · Vegetarian", dietType: "veg", priceTier: "₹", rating: 4.3, reviewCount: 167, locationLabel: "Ambalapuzha · 0.3 km from temple", distanceFromCenterKm: 0.3, amenities: ["Group Seating"], description: "Demo catalog entry — known for its Palpayasam-style dessert.", heroImage: IMG.cozyInterior, galleryImages: [IMG.dessert], menu: vegThaliMenu() },
  ...moreRestaurants(),
];

export function getRestaurantsForDestination(destinationId: string) {
  return MOCK_RESTAURANTS.filter((r) => r.destinationId === destinationId);
}

export function getPopularRestaurants(destinationId: string) {
  return MOCK_RESTAURANTS.filter((r) => r.destinationId === destinationId && r.popular);
}

export function getRestaurant(id: string) {
  return MOCK_RESTAURANTS.find((r) => r.id === id) ?? null;
}

export function findMenuItem(restaurant: Restaurant, itemId: string): MenuItem | undefined {
  for (const category of restaurant.menu) {
    const item = category.items.find((i) => i.id === itemId);
    if (item) return item;
  }
  return undefined;
}
