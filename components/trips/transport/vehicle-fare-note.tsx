"use client";

import { Loader2, Route } from "lucide-react";
import type { VehicleFares } from "@/lib/backend-vehicle-fares";

/** Says where the vehicle prices on this page come from. */
export function VehicleFareNote({ fares }: { fares: VehicleFares }) {
  if (fares.source === "sample") return null;
  if (fares.source === "loading") {
    return (
      <p className="flex items-center gap-2 font-body text-xs text-text-grey" data-fare-source="loading">
        <Loader2 size={13} className="animate-spin" /> Working out fares for your route…
      </p>
    );
  }
  if (fares.source === "unavailable") {
    return (
      <p className="rounded-lg bg-amber-50 px-3 py-2 font-body text-xs text-amber-800" data-fare-source="unavailable">
        Couldn&apos;t work out your route&apos;s distance, so these are sample prices. Set your start point and stops on the Destinations step to get backend fares.
      </p>
    );
  }
  return (
    <p className="flex items-center gap-2 rounded-lg bg-mint/10 px-3 py-2 font-body text-xs text-navy" data-fare-source="backend">
      <Route size={14} /> Backend fares for your {fares.routeKm} km round trip: base fare, then a rate per km.
    </p>
  );
}
