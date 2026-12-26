/**
 * Admin Panel — counts of the listing records the customer-facing app
 * currently reads. These are real counts of real records, but the records
 * themselves are the frontend's static demo catalogs, so the dashboard
 * labels them as such. Revenue and booking-value figures are deliberately
 * NOT shown: there are no verified transaction records yet (report §3.1,
 * §3.7).
 *
 * Backend mode: loadBackendListingStats() counts the verified, active
 * listings in the backend database instead (GET /search/listings).
 */

import { adminFetch } from "./backend-client";

import { HOTELS } from "@/lib/mock-hotel-catalog";
import { MOCK_HOTELS } from "@/lib/hotel-booking-data";
import { RESTAURANTS } from "@/lib/mock-restaurant-catalog";
import { ACTIVITIES } from "@/lib/mock-activity-catalog";
import { MOCK_VEHICLES, MOCK_KSRTC_SERVICES } from "@/lib/vehicle-booking-data";
import { KERALA_LOCATIONS } from "@/lib/kerala-locations";

export interface CatalogStat {
  key: string;
  label: string;
  count: number;
  source: string;
}

export function getCatalogStats(): CatalogStat[] {
  return [
    { key: "destinations", label: "Trip-builder destinations", count: KERALA_LOCATIONS.length, source: "lib/kerala-locations.ts" },
    { key: "hotels-trip", label: "Hotels (trip builder)", count: HOTELS.length, source: "lib/mock-hotel-catalog.ts" },
    { key: "hotels-booking", label: "Hotels (standalone booking)", count: MOCK_HOTELS.length, source: "lib/hotel-booking-data.ts" },
    { key: "restaurants", label: "Restaurants", count: RESTAURANTS.length, source: "lib/mock-restaurant-catalog.ts" },
    { key: "activities", label: "Activities", count: ACTIVITIES.length, source: "lib/mock-activity-catalog.ts" },
    { key: "vehicles", label: "Private vehicles", count: MOCK_VEHICLES.length, source: "lib/vehicle-booking-data.ts" },
    { key: "ksrtc", label: "KSRTC services", count: MOCK_KSRTC_SERVICES.length, source: "lib/vehicle-booking-data.ts" },
  ];
}

const BACKEND_LISTING_TYPES = [
  { type: "HOTEL", label: "Hotels" },
  { type: "RESTAURANT", label: "Restaurants" },
  { type: "ACTIVITY", label: "Activities" },
  { type: "VEHICLE", label: "Vehicles" },
] as const;

export async function loadBackendListingStats(): Promise<CatalogStat[]> {
  return Promise.all(
    BACKEND_LISTING_TYPES.map(async ({ type, label }) => {
      const res = await adminFetch<{ meta: { totalInDb: number } }>(`/search/listings?type=${type}&limit=1`);
      return { key: type.toLowerCase(), label, count: res.meta.totalInDb, source: `Backend: listings of type ${type}` };
    })
  );
}
