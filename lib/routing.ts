/**
 * Map Planner Lab prototype — road routing via the public OSRM demo
 * server (router.project-osrm.org), no API key required. This is the
 * ONLY place an OSRM URL is built, so swapping providers later (a paid
 * OSRM deployment, Mapbox Directions, GraphHopper, etc.) only means
 * replacing `getRoadLeg`'s body — every caller just awaits a `RouteLeg`.
 *
 * OSRM's public demo instance is rate-limited and meant for light,
 * non-production testing — exactly what this isolated prototype is.
 * Requests are issued ONE LEG AT A TIME, sequentially (see
 * `getRoadRoute` below), rather than firing every leg in parallel, to
 * stay a reasonable citizen of a shared public service.
 *
 * This planner is exclusively for ROAD-BASED trip planning — there is no
 * ferry/boat/water-transport concept anywhere in this module or its
 * callers. A leg with no usable road path (OSRM returns anything other
 * than "Ok") comes back as `{ status: "unavailable" }` with a plain
 * "Road route unavailable" reason — callers must never silently
 * substitute a straight-line distance presented as a road distance for
 * one of these, and must never draw a line on the map for it.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

export interface RouteLegOk extends LatLng {
  status: "ok";
  from: LatLng;
  to: LatLng;
  /** [lat, lng] pairs along the actual road geometry — ready for a
   *  Leaflet Polyline. */
  coordinates: [number, number][];
  distanceKm: number;
  durationMin: number;
}

export interface RouteLegUnavailable {
  status: "unavailable";
  from: LatLng;
  to: LatLng;
  reason: string;
}

export type RouteLeg = RouteLegOk | RouteLegUnavailable;

const OSRM_BASE = "https://router.project-osrm.org/route/v1/driving";

export async function getRoadLeg(from: LatLng, to: LatLng, signal?: AbortSignal): Promise<RouteLeg> {
  try {
    const url = `${OSRM_BASE}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal });
    if (!res.ok) {
      return { status: "unavailable", from, to, reason: "The routing service didn't respond. Distance and time for this leg aren't available." };
    }
    const data: { code: string; routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[] } = await res.json();
    const route = data.routes?.[0];
    if (data.code !== "Ok" || !route) {
      return {
        status: "unavailable",
        from,
        to,
        reason: "Road route unavailable between these two points.",
      };
    }
    return {
      status: "ok",
      from,
      to,
      coordinates: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      distanceKm: Math.round(route.distance / 100) / 10,
      durationMin: Math.max(1, Math.round(route.duration / 60)),
    } as RouteLegOk;
  } catch (err) {
    if ((err as Error)?.name === "AbortError") throw err;
    return { status: "unavailable", from, to, reason: "Couldn't reach the routing service. Check your connection and try again." };
  }
}

/** One sequential call per consecutive pair of `points` — `points.length - 1`
 *  legs in total. A failed/unavailable leg does not stop the rest of the
 *  route from being computed. */
export async function getRoadRoute(points: LatLng[], signal?: AbortSignal): Promise<RouteLeg[]> {
  const legs: RouteLeg[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    legs.push(await getRoadLeg(points[i], points[i + 1], signal));
  }
  return legs;
}

export function summarizeLegs(legs: RouteLeg[]) {
  const ok = legs.filter((l): l is RouteLegOk => l.status === "ok");
  return {
    totalDistanceKm: Math.round(ok.reduce((sum, l) => sum + l.distanceKm, 0) * 10) / 10,
    totalDurationMin: ok.reduce((sum, l) => sum + l.durationMin, 0),
    unavailableCount: legs.length - ok.length,
    allOk: ok.length === legs.length && legs.length > 0,
  };
}
