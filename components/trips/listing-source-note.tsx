"use client";

import { AlertTriangle, Database, Loader2 } from "lucide-react";
import type { ListingSource } from "@/lib/backend-catalog";
import type { BackendPlace } from "@/lib/backend-places";

/** Says where a planner list came from, when it isn't the plain sample catalog. */
export function ListingSourceNote({
  source,
  count,
  noun,
  nearby,
}: {
  source: ListingSource;
  count: number;
  noun: string;
  /** Set when they are from the nearest town, not the stop itself. */
  nearby?: BackendPlace;
}) {
  if (source === "sample") return null;
  if (source === "loading") {
    return (
      <p className="flex items-center gap-2 font-body text-xs text-text-grey" data-listing-source="loading">
        <Loader2 size={13} className="animate-spin" /> Loading {noun} from the TripConsole backend…
      </p>
    );
  }
  if (source === "backend-failed") {
    return (
      <p
        className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 font-body text-xs text-amber-800"
        data-listing-source="backend-failed"
      >
        <AlertTriangle size={13} /> Couldn&apos;t reach the backend, so these are sample {noun}.
      </p>
    );
  }
  return (
    <p
      className="inline-flex w-fit items-center gap-2 rounded-full bg-mint/15 px-3 py-1 font-body text-xs font-semibold text-navy"
      data-listing-source="backend"
    >
      <Database size={13} className="text-mint" /> {count} verified {noun}
      {nearby ? ` in ${nearby.name}, about ${Math.max(1, Math.round(nearby.distanceKm))} km away,` : ""} from the TripConsole backend
    </p>
  );
}
