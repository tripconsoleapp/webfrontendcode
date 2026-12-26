"use client";

/**
 * Backend fares for the trip planner's vehicles.
 *
 * Each planner vehicle (lib/mock-vehicle-catalog.ts) has a backend listing
 * seeded from it: the search API names it in `catalogRef`
 * ("vehicle:<planner id>"). In a backend session the planner shows that
 * listing's fare for the trip's road route, round trip, instead of the
 * sample catalog's flat price, and saves the km with the vehicle so the
 * backend's cost snapshot prices it the same way
 * (backend: vehicleFare in src/trips/trip-cost.service.ts).
 */
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { DEMO_MODE } from "@/lib/demo-backend";
import { getDestinationsSummary } from "@/lib/listing-draft";
import { getRoadRoute, type LatLng } from "@/lib/routing";

export interface VehicleFareRates {
  basePrice: number;
  baseKm: number;
  extraPerKm: number;
}

/** The base fare covers the first baseKm; each km after it costs extraPerKm. */
export function vehicleFare(r: VehicleFareRates, km: number): number {
  return Math.round(r.basePrice + Math.max(0, km - r.baseKm) * r.extraPerKm);
}

type AuthedFetch = ReturnType<typeof useAuth>["authedFetch"];
interface BackendVehicle {
  catalogRef?: string | null;
  vehicleDetails?: Partial<VehicleFareRates> | null;
}

let ratesPromise: Promise<Map<string, VehicleFareRates>> | null = null;

/** Every backend vehicle's rates, by planner vehicle id (fetched once). */
function loadRates(authedFetch: AuthedFetch): Promise<Map<string, VehicleFareRates>> {
  ratesPromise ??= (async () => {
    const rates = new Map<string, VehicleFareRates>();
    for (let page = 1; page <= 20; page++) {
      const res = await authedFetch<{ data: BackendVehicle[]; meta: { hasMore: boolean } }>(
        `/search/listings?type=VEHICLE&limit=50&page=${page}`
      );
      for (const v of res.data) {
        const d = v.vehicleDetails;
        const ref = v.catalogRef?.startsWith("vehicle:") ? v.catalogRef.slice("vehicle:".length) : null;
        if (ref && d && [d.basePrice, d.baseKm, d.extraPerKm].every((n) => typeof n === "number")) {
          rates.set(ref, d as VehicleFareRates);
        }
      }
      if (!res.meta.hasMore) break;
    }
    return rates;
  })().catch((err) => {
    ratesPromise = null;
    throw err;
  });
  return ratesPromise;
}

/** Road km from the start, through every stop, and back to the start. */
async function loadRouteKm(): Promise<number | null> {
  const s = getDestinationsSummary();
  if (!s || !Number.isFinite(s.startLocationLat) || !Number.isFinite(s.startLocationLng)) return null;
  const stops = s.stops.filter((x) => Number.isFinite(x.lat) && Number.isFinite(x.lng));
  if (stops.length === 0 || stops.length !== s.stops.length) return null;
  const start: LatLng = { lat: s.startLocationLat as number, lng: s.startLocationLng as number };
  const legs = await getRoadRoute([start, ...stops.map((x) => ({ lat: x.lat as number, lng: x.lng as number })), start]);
  if (legs.length === 0 || legs.some((l) => l.status !== "ok")) return null;
  return Math.round(legs.reduce((sum, l) => sum + (l.status === "ok" ? l.distanceKm : 0), 0));
}

export type FareSource = "sample" | "loading" | "backend" | "unavailable";

export interface VehicleFares {
  /** The trip's round-trip road km, once known. */
  routeKm: number | null;
  source: FareSource;
  /** The price to show and save for a planner vehicle: the backend fare
   *  when it can be worked out, else the sample catalog's price. */
  priceOf: (vehicle: { id: string; price: number }) => number;
  /** True when priceOf gives the backend fare for this vehicle. */
  hasFare: (vehicleId: string) => boolean;
}

export function useVehicleFares(): VehicleFares {
  const { status, isDemoSession, authedFetch } = useAuth();
  const useBackend = !DEMO_MODE && status === "authenticated" && !isDemoSession;
  const [state, setState] = useState<{ rates: Map<string, VehicleFareRates>; routeKm: number | null } | "failed" | null>(null);

  useEffect(() => {
    if (!useBackend) return;
    let cancelled = false;
    Promise.all([loadRates(authedFetch), loadRouteKm().catch(() => null)])
      .then(([rates, routeKm]) => !cancelled && setState({ rates, routeKm }))
      .catch(() => !cancelled && setState("failed"));
    return () => {
      cancelled = true;
    };
  }, [useBackend, authedFetch]);

  const ready = useBackend && state && state !== "failed" ? state : null;
  const fareOf = (id: string) => {
    const r = ready?.rates.get(id);
    return r && ready?.routeKm ? vehicleFare(r, ready.routeKm) : null;
  };
  return {
    routeKm: ready?.routeKm ?? null,
    source: !useBackend ? "sample" : state === null ? "loading" : ready && ready.routeKm ? "backend" : "unavailable",
    priceOf: (v) => fareOf(v.id) ?? v.price,
    hasFare: (id) => fareOf(id) !== null,
  };
}
