/**
 * Discovery Engine — live route-detour client.
 *
 * Pure (non-React) caching/de-duplication/concurrency-limiting layer around
 * lib/discovery/service.ts's `getCalculatedRouteDetour`. Kept separate from
 * the React hook that consumes it (components/trips/discovery/
 * use-live-route-detours.ts) so this logic — the part that actually matters
 * for "don't hammer OSRM" — is plain, synchronous-to-reason-about, and
 * testable with a standalone script the same way the rest of
 * lib/discovery/* is (see scripts/discovery-audit.ts), without needing a
 * React test renderer.
 *
 * All state here is module-level by design: a result or an in-flight
 * request is shared across every Route Discovery mount in the session, so
 * re-opening Discovery, or two components asking about the same
 * origin/stop/destination combination at once, never re-asks OSRM twice.
 */
import { getCalculatedRouteDetour } from "./service";
import { isValidCoordinate, type GeoPoint } from "./geo";
import type { DetourResult } from "./route-intelligence";
import { createConcurrencyLimiter } from "./concurrency-limiter";

export interface DetourRequest {
  /** Stable de-duplication/cache key — callers build this from whatever
   *  identifies the origin/stop/destination combination (e.g. 3 ids). */
  key: string;
  origin: GeoPoint;
  stop: GeoPoint;
  destination: GeoPoint;
}

const REQUEST_TIMEOUT_MS = 8000;
// Each task is itself up to 3 parallel OSRM requests (see
// calculateRealRouteDetour), so this keeps the worst case at 6 parallel
// requests to the shared public OSRM demo server rather than unbounded.
const limiter = createConcurrencyLimiter(2);

/** Results worth reusing indefinitely for the rest of the session — never
 *  an "unavailable" outcome, so a later retry always gets a fresh attempt
 *  instead of being permanently stuck on a transient failure. */
const resultCache = new Map<string, DetourResult>();
/** Every most-recently-settled attempt, including "unavailable" ones —
 *  lets a consumer tell "still fetching" (no entry yet) apart from "fetched
 *  and it failed" (entry present, confidence "unavailable") without that
 *  failure being treated as a reusable result. */
const lastAttemptResult = new Map<string, DetourResult>();
const inFlight = new Map<string, { promise: Promise<DetourResult>; controller: AbortController }>();

function timedOutResult(reason: string): DetourResult {
  return {
    calculationMethod: "osrm-route-comparison",
    confidence: "unavailable",
    additionalDistanceKm: null,
    additionalTimeMin: null,
    reason,
  };
}

export function missingCoordsResult(): DetourResult {
  return {
    calculationMethod: "osrm-route-comparison",
    confidence: "unavailable",
    additionalDistanceKm: null,
    additionalTimeMin: null,
    reason: "Missing or invalid coordinates for this stop or route.",
  };
}

export function hasValidCoordinates(req: DetourRequest): boolean {
  return isValidCoordinate(req.origin) && isValidCoordinate(req.stop) && isValidCoordinate(req.destination);
}

export function getCachedResult(key: string): DetourResult | undefined {
  return resultCache.get(key);
}

export function getLastAttemptResult(key: string): DetourResult | undefined {
  return lastAttemptResult.get(key);
}

/** Starts (or reuses an in-flight/already-cached) calculation for one
 *  request. Never caches an "unavailable" result in `resultCache` — a later
 *  retry (network recovers, OSRM comes back) always gets a fresh attempt
 *  instead of being stuck; `lastAttemptResult` still records it so a
 *  consumer can render "unavailable" instead of "loading" meanwhile. */
export function fetchDetour(req: DetourRequest): { promise: Promise<DetourResult>; controller: AbortController } {
  const cached = resultCache.get(req.key);
  if (cached) return { promise: Promise.resolve(cached), controller: new AbortController() };

  const existing = inFlight.get(req.key);
  if (existing) return existing;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const promise = limiter.schedule(() =>
    getCalculatedRouteDetour(req.origin, req.stop, req.destination, controller.signal)
  )
    .then((result) => {
      if (result.confidence !== "unavailable") resultCache.set(req.key, result);
      return result;
    })
    .catch((err): DetourResult => {
      if ((err as Error)?.name === "AbortError") return timedOutResult("Road-route calculation timed out.");
      return timedOutResult("Couldn't reach the routing service.");
    })
    .then((result) => {
      lastAttemptResult.set(req.key, result);
      return result;
    })
    .finally(() => {
      clearTimeout(timeoutId);
      // Only this entry's own controller "owns" the slot — a later caller
      // may have already replaced it.
      if (inFlight.get(req.key)?.controller === controller) inFlight.delete(req.key);
    });

  const entry = { promise, controller };
  inFlight.set(req.key, entry);
  return entry;
}

/** Aborts the in-flight request for `key`, but only if `controller` is still
 *  the one actually registered for it (a later caller may have already
 *  superseded it) — safe to call unconditionally from a cleanup. */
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
