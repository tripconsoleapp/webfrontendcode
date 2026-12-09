/**
 * Discovery Engine — live route-attraction-discovery client.
 *
 * Pure (non-React) caching/de-duplication/concurrency-limiting layer around
 * lib/discovery/service.ts's `discoverAttractionsAlongRoute`, mirroring
 * route-detour-client.ts's shape (and sharing its concurrency-limiter
 * primitive) so Route Discovery's two async data needs — "what's the
 * detour to this stop" and "what attractions exist along this leg at all" —
 * behave the same way under load, failure, and route changes.
 *
 * Deliberately caches the RAW, un-filtered corridor search (a generous fixed
 * maxResults, no excludeIds) keyed only by the leg's origin/destination —
 * "attractions already in the trip" and "already shown as a curated
 * suggestion" are applied afterward, in JS, by the consuming hook. That
 * keeps the cache valid across trip-state changes (adding/removing a
 * destination elsewhere never invalidates an already-fetched leg's corridor
 * search) instead of re-running a road-geometry fetch every time the
 * exclude set changes.
 */
import { discoverAttractionsAlongRoute } from "./service";
import { isValidCoordinate, type GeoPoint } from "./geo";
import type { RouteAttractionMatch } from "./route-attractions";
import { createConcurrencyLimiter } from "./concurrency-limiter";

export interface AttractionDiscoveryRequest {
  /** Stable cache/de-dup key for this leg — callers build this from the
   *  leg's origin/destination ids (or coordinates if ids aren't stable). */
  key: string;
  origin: GeoPoint;
  destination: GeoPoint;
}

export interface AttractionDiscoveryOutcome {
  status: "success" | "error";
  matches: RouteAttractionMatch[];
  usedRoadGeometry: boolean;
  reason?: string;
}

const REQUEST_TIMEOUT_MS = 8000;
// One request per leg is a single getRoadLeg call (not 3, unlike a detour
// calculation), so this can run a little more generously in parallel with
// the detour client without the combined worst case growing unreasonably.
const limiter = createConcurrencyLimiter(2);
// Generous — real per-leg result count is capped much lower by the hook
// after exclude-filtering; this just bounds how much raw data is cached.
const RAW_MAX_RESULTS = 20;
const RAW_CORRIDOR_WIDTH_KM = 8;

const resultCache = new Map<string, AttractionDiscoveryOutcome>();
const lastAttemptResult = new Map<string, AttractionDiscoveryOutcome>();
const inFlight = new Map<string, { promise: Promise<AttractionDiscoveryOutcome>; controller: AbortController }>();

function errorOutcome(reason: string): AttractionDiscoveryOutcome {
  return { status: "error", matches: [], usedRoadGeometry: false, reason };
}

export function hasValidCoordinates(req: AttractionDiscoveryRequest): boolean {
  return isValidCoordinate(req.origin) && isValidCoordinate(req.destination);
}

export function getCachedResult(key: string): AttractionDiscoveryOutcome | undefined {
  return resultCache.get(key);
}

export function getLastAttemptResult(key: string): AttractionDiscoveryOutcome | undefined {
  return lastAttemptResult.get(key);
}

/** Starts (or reuses an in-flight/already-cached) corridor search for one
 *  leg. Never caches an "error" outcome — a later retry always gets a fresh
 *  attempt instead of being stuck on a transient failure. */
export function fetchAttractions(
  req: AttractionDiscoveryRequest
): { promise: Promise<AttractionDiscoveryOutcome>; controller: AbortController } {
  const cached = resultCache.get(req.key);
  if (cached) return { promise: Promise.resolve(cached), controller: new AbortController() };

  const existing = inFlight.get(req.key);
  if (existing) return existing;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const promise = limiter
    .schedule(() =>
      discoverAttractionsAlongRoute(req.origin, req.destination, {
        corridorWidthKm: RAW_CORRIDOR_WIDTH_KM,
        maxResults: RAW_MAX_RESULTS,
        signal: controller.signal,
      })
    )
    .then((result): AttractionDiscoveryOutcome => ({ status: "success", ...result }))
    .catch((err): AttractionDiscoveryOutcome => {
      if ((err as Error)?.name === "AbortError") return errorOutcome("Attraction search timed out.");
      return errorOutcome("Couldn't search for attractions along this route.");
    })
    .then((outcome) => {
      if (outcome.status === "success") resultCache.set(req.key, outcome);
      lastAttemptResult.set(req.key, outcome);
      return outcome;
    })
    .finally(() => {
      clearTimeout(timeoutId);
      if (inFlight.get(req.key)?.controller === controller) inFlight.delete(req.key);
    });

  const entry = { promise, controller };
  inFlight.set(req.key, entry);
  return entry;
}

/** Aborts the in-flight request for `key`, but only if `controller` is still
 *  the one actually registered for it — safe to call unconditionally from a
 *  cleanup. */
export function abortIfOwner(key: string, controller: AbortController): void {
  if (inFlight.get(key)?.controller === controller) {
    controller.abort();
    inFlight.delete(key);
  }
}

// ---------------------------------------------------------------------
// Test-only helpers — not used by the hook, only by scripts/discovery-audit.ts
// ---------------------------------------------------------------------
export function __resetForTests(): void {
  resultCache.clear();
  lastAttemptResult.clear();
  inFlight.clear();
  limiter.__reset();
}
export function __getActiveCount(): number {
  return limiter.getActiveCount();
}
export function __getMaxConcurrent(): number {
  return limiter.maxConcurrent;
}
