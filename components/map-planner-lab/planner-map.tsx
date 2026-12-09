"use client";

import dynamic from "next/dynamic";
import type { PlannerMapInnerProps } from "./planner-map-inner";

const PlannerMapInner = dynamic(() => import("./planner-map-inner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#e8e6df]">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-navy/20 border-t-orange" />
      <p className="font-body text-sm text-text-grey">Loading map...</p>
    </div>
  ),
});

/** Isolated to the Map Planner Lab prototype — never imported by, and
 *  never importing from, the existing Organizer location-picker map
 *  (components/trips/location/location-map.tsx) or itinerary route map
 *  (components/trips/leaflet-route-map.tsx), so nothing here can affect
 *  either. */
export function PlannerMap(props: PlannerMapInnerProps) {
  return <PlannerMapInner {...props} />;
}
