"use client";

/**
 * Route Discovery — live, arbitrary-route attraction discovery.
 *
 * Mirrors use-live-route-detours.ts's pattern exactly, but drives
 * lib/discovery/service.ts's `discoverAttractionsAlongRoute` (via
 * lib/discovery/route-attraction-client.ts) instead of the per-stop detour
 * calculation. Separate hook because the two have different cache keys (one
 * per leg here, one per origin/stop/destination triple there) and different
 * result shapes — but the same caching/dedup/concurrency/abort layer
 * (lib/discovery/concurrency-limiter.ts) underpins both.
 */
import { useEffect, useMemo, useReducer } from "react";
import {
  abortIfOwner,
  fetchAttractions,
  getCachedResult,
  getLastAttemptResult,
  hasValidCoordinates,
  type AttractionDiscoveryOutcome,
  type AttractionDiscoveryRequest,
} from "@/lib/discovery/route-attraction-client";
import type { RouteAttractionMatch } from "@/lib/discovery/route-attractions";

export type { AttractionDiscoveryRequest };

export type AttractionDiscoveryState =
  | { status: "loading" }
  | { status: "success"; matches: RouteAttractionMatch[]; usedRoadGeometry: boolean }
  | { status: "error"; reason?: string };

function toState(outcome: AttractionDiscoveryOutcome): AttractionDiscoveryState {
  if (outcome.status === "error") return { status: "error", reason: outcome.reason };
  return { status: "success", matches: outcome.matches, usedRoadGeometry: outcome.usedRoadGeometry };
}

/** Drives live, arbitrary-route attraction discovery for a set of route legs
 *  (one request per leg — not per curated stop). `requests` should be a
 *  fresh array each render; the hook derives its own stable dependency key
 *  from the requests' `key` fields, so passing a new array with the same
 *  keys does not re-trigger fetches. A failed or slow leg never blocks the
 *  others — each is tracked and rendered independently. */
export function useRouteAttractionDiscovery(
  requests: AttractionDiscoveryRequest[]
): Record<string, AttractionDiscoveryState> {
  const requestsSignature = requests.map((r) => r.key).join("|");
  // Bumped only from inside a promise callback (never synchronously in the
  // effect body) purely to force a re-render once a result settles — the
  // actual state is always re-derived from the module-level caches below.
  const [version, bumpVersion] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    let active = true;
    const started: { key: string; controller: AbortController }[] = [];

    for (const req of requests) {
      if (getCachedResult(req.key)) continue;
      if (!hasValidCoordinates(req)) continue;

      const { promise, controller } = fetchAttractions(req);
      started.push({ key: req.key, controller });
      promise.then(() => {
        if (active) bumpVersion();
      });
    }

    return () => {
      active = false;
      for (const { key, controller } of started) abortIfOwner(key, controller);
    };
    // requestsSignature is the real, stable dependency; `requests` itself is
    // a new array identity every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestsSignature]);

  return useMemo(() => {
    const next: Record<string, AttractionDiscoveryState> = {};
    for (const req of requests) {
      if (!hasValidCoordinates(req)) {
        next[req.key] = { status: "error", reason: "Missing or invalid coordinates for this route." };
        continue;
      }
      const settled = getCachedResult(req.key) ?? getLastAttemptResult(req.key);
      next[req.key] = settled ? toState(settled) : { status: "loading" };
    }
    return next;
    // `version` is intentionally a dependency purely to force recomputation
    // after a promise settles and updates the module-level caches above —
    // it is not read inside the body.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestsSignature, version]);
}
