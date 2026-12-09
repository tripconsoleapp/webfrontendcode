"use client";

import { useEffect, useRef, useState } from "react";
import { getRoadRoute, LatLng, RouteLeg } from "./routing";

/**
 * Shared road-routing hook for the real Organizer trip-creation flow —
 * the exact same lib/routing.ts OSRM call Map Planner Lab already uses,
 * wired into components/trips/destinations-flow.tsx,
 * components/trips/leaflet-route-map.tsx, and
 * components/trips/add-destination-drawer.tsx so all three show one
 * consistent, honestly-labeled road distance/time instead of the
 * straight-line lib/kerala-locations.ts estimate. This never replaces
 * that file or its other callers (lib/itinerary.ts's travel blocks still
 * use it) — it's additive, only for what consumes this hook.
 *
 * Sequential per-leg fetch, aborts any in-flight request when `points`
 * changes, and never guesses: an unavailable leg stays
 * `{status:"unavailable"}` in the returned array rather than being
 * dropped or replaced with an invented number.
 */
export function useRoadRoute(points: LatLng[]): { legs: RouteLeg[]; loading: boolean } {
  const [legs, setLegs] = useState<RouteLeg[]>([]);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const key = points.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join("|");

  useEffect(() => {
    abortRef.current?.abort();
    if (points.length < 2) {
      setLegs([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    getRoadRoute(points, controller.signal)
      .then((result) => {
        setLegs(result);
        setLoading(false);
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setLegs([]);
        setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { legs, loading };
}
