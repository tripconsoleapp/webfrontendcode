"use client";

/**
 * Route Discovery — live, OSRM-backed detour calculations.
 *
 * This hook is the wiring layer Phase 4/5's data-architecture work left as a
 * deliberate follow-up (see lib/discovery/route-intelligence.ts's header
 * comment): it drives lib/discovery/service.ts's `getCalculatedRouteDetour`
 * from the actual Route Discovery UI. All caching, request de-duplication,
 * concurrency limiting, and timeouts live in lib/discovery/
 * route-detour-client.ts (plain, non-React, independently testable) — this
 * file only adds the React plumbing: triggering fetches on mount/route
 * change, aborting stale ones, and re-rendering once a result settles.
 */
import { useEffect, useMemo, useReducer } from "react";
import {
  abortIfOwner,
  fetchDetour,
  getCachedResult,
  getLastAttemptResult,
  hasValidCoordinates,
  missingCoordsResult,
  type DetourRequest,
} from "@/lib/discovery/route-detour-client";
import type { DetourResult } from "@/lib/discovery/route-intelligence";

export type { DetourRequest };

export type LiveDetourState =
  | { status: "loading" }
  | { status: "calculated"; result: DetourResult }
  | { status: "indicative"; result: DetourResult }
  | { status: "unavailable"; result: DetourResult };

function toState(result: DetourResult): LiveDetourState {
  if (result.confidence === "calculated") return { status: "calculated", result };
  if (result.confidence === "indicative") return { status: "indicative", result };
  return { status: "unavailable", result };
}

/** Drives live OSRM-backed detour calculations for a set of route
 *  suggestions. `requests` should be a fresh array each render — the hook
 *  derives its own stable dependency key from the requests' `key` fields, so
 *  passing a new array with the same keys does not re-trigger fetches. */
export function useLiveRouteDetours(requests: DetourRequest[]): Record<string, LiveDetourState> {
  const requestsSignature = requests.map((r) => r.key).join("|");
  // Bumped only from inside a promise callback (never synchronously in the
  // effect body) purely to force a re-render once a result settles — the
  // actual state is always re-derived from the module-level caches below,
  // never stored directly in React state.
  const [version, bumpVersion] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    let active = true;
    const started: { key: string; controller: AbortController }[] = [];

    for (const req of requests) {
      if (getCachedResult(req.key)) continue;
      if (!hasValidCoordinates(req)) continue;

      const { promise, controller } = fetchDetour(req);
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
    const next: Record<string, LiveDetourState> = {};
    for (const req of requests) {
      if (!hasValidCoordinates(req)) {
        next[req.key] = { status: "unavailable", result: missingCoordsResult() };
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
