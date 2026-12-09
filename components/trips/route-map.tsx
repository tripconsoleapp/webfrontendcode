"use client";

import dynamic from "next/dynamic";
import { KeralaLocation } from "@/lib/kerala-locations";
import { RouteLeg } from "@/lib/routing";

const LeafletRouteMap = dynamic(() => import("./leaflet-route-map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-[20px] border border-navy/10 bg-[#e8e6df] shadow-lg shadow-navy/10">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-navy/20 border-t-orange" />
      <p className="font-body text-sm text-text-grey">Loading map...</p>
    </div>
  ),
});

interface RouteMapProps {
  stops: KeralaLocation[];
  compact?: boolean;
  selectedId?: string | null;
  onSelectStop?: (id: string) => void;
  showFitControl?: boolean;
  legs?: RouteLeg[];
  /** Optional and additive — omitted (the default everywhere today) means
   *  the map behaves exactly as before. When provided, tapping/clicking
   *  an empty point on the map reports that point's lat/lng; existing
   *  marker-click (onSelectStop) behavior is unaffected either way. */
  onMapClick?: (lat: number, lng: number) => void;
}

export function RouteMap(props: RouteMapProps) {
  return <LeafletRouteMap {...props} />;
}
