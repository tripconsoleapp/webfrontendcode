/**
 * Listings the trip planner loaded from the backend (GET /search/listings),
 * already turned into the planner's Hotel / Restaurant / Activity shapes.
 *
 * The results pages put every listing they show in here, so the detail,
 * room and menu pages that follow can find a backend listing by its id the
 * same way they find a sample one. Kept in sessionStorage so a reload of a
 * detail page still works.
 *
 * This file imports no catalog, so the mock catalogs can read it.
 */
import type { Activity } from "./mock-activity-catalog";
import type { Hotel } from "./mock-hotel-catalog";
import type { Restaurant } from "./mock-restaurant-catalog";

const KEY = "tripconsole:backend-listings";

type Store = {
  hotel: Record<string, Hotel>;
  restaurant: Record<string, Restaurant>;
  activity: Record<string, Activity>;
};
export type BackendListingKind = keyof Store;
type ItemOf<K extends BackendListingKind> = Store[K][string];

let memory: Store | null = null;

function read(): Store {
  if (memory) return memory;
  const empty: Store = { hotel: {}, restaurant: {}, activity: {} };
  if (typeof window === "undefined") return empty;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    memory = raw ? { ...empty, ...(JSON.parse(raw) as Partial<Store>) } : empty;
  } catch {
    memory = empty;
  }
  return memory;
}

export function rememberBackendListings<K extends BackendListingKind>(kind: K, items: ItemOf<K>[]) {
  if (typeof window === "undefined" || items.length === 0) return;
  const store = read();
  const bucket = store[kind] as Record<string, ItemOf<K>>;
  for (const item of items) bucket[item.id] = item;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // Storage full or blocked: the in-memory copy still serves this tab.
  }
}

export function findBackendListing<K extends BackendListingKind>(kind: K, id: string): ItemOf<K> | undefined {
  return (read()[kind] as Record<string, ItemOf<K>>)[id];
}
