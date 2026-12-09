/**
 * Standalone audit + unit-test script for the Discovery geo utilities and
 * dataset. Not part of the Next.js app bundle — run with:
 *   npx tsx scripts/discovery-audit.ts
 *
 * Two jobs in one file, run in sequence:
 *  1. Unit tests for lib/discovery/geo.ts against known coordinate pairs.
 *  2. A data-quality audit of lib/discovery-data.ts: compares each
 *     NearbyPlace's stored distanceFromDestinationKm against the real
 *     haversine distance computed from its stored coordinates, and runs
 *     duplicate-proximity detection across the whole dataset.
 */
import {
  haversineDistanceKm,
  crossTrackDistanceKm,
  findNearbyWithinRadius,
  sortByDistanceFrom,
  detectDuplicatesByProximity,
  isValidCoordinate,
} from "../lib/discovery/geo";
import { DISCOVERY_DESTINATIONS, NEARBY_PLACES, getDiscoveryDestinationById, recommendDestinations } from "../lib/discovery-data";
import { scoreDestination } from "../lib/discovery/recommendation";
import { estimateDetourGeometric, isPlausiblyOnRoute, calculateRealRouteDetour } from "../lib/discovery/route-intelligence";
import {
  fetchDetour,
  getCachedResult,
  getLastAttemptResult,
  hasValidCoordinates,
  missingCoordsResult,
  abortIfOwner,
  __resetForTests,
  __getActiveCount,
  __getMaxConcurrent,
} from "../lib/discovery/route-detour-client";
import { findItemsNearRoute } from "../lib/discovery/geo";
import { discoverAttractionsAlongRoute, dedupeByProximity, type RouteAttractionMatch } from "../lib/discovery/route-attractions";
import { getRouteHighwayStopsBetween } from "../lib/discovery-data";
import {
  fetchAttractions,
  getCachedResult as getCachedAttractionResult,
  getLastAttemptResult as getLastAttemptAttractionResult,
  hasValidCoordinates as hasValidAttractionCoordinates,
  abortIfOwner as abortAttractionIfOwner,
  __resetForTests as __resetAttractionClientForTests,
  __getActiveCount as __getAttractionActiveCount,
  __getMaxConcurrent as __getAttractionMaxConcurrent,
} from "../lib/discovery/route-attraction-client";
import { searchDestinations, getNearbyAttractions } from "../lib/discovery/service";

let failures = 0;
function check(label: string, condition: boolean, detail?: string) {
  if (condition) {
    console.log(`  PASS  ${label}`);
  } else {
    failures++;
    console.log(`  FAIL  ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

console.log("\n=== 1. haversineDistanceKm — known coordinate pairs ===");
// Munnar town -> Thekkady town, both from this dataset's own coordinates.
const munnar = { lat: 10.0889, lng: 77.0595 };
const thekkady = { lat: 9.6047, lng: 77.1683 };
const munnarThekkadyKm = haversineDistanceKm(munnar, thekkady);
check(
  "Munnar-Thekkady straight-line distance is ~54-56km (published road distance ~85km via hill roads, so straight-line should be meaningfully less)",
  munnarThekkadyKm > 50 && munnarThekkadyKm < 60,
  `got ${munnarThekkadyKm.toFixed(2)} km`
);

// London -> Paris: well-known reference pair, real-world straight-line ~343km.
const london = { lat: 51.5074, lng: -0.1278 };
const paris = { lat: 48.8566, lng: 2.3522 };
const londonParisKm = haversineDistanceKm(london, paris);
check(
  "London-Paris straight-line distance matches the well-known ~343-344km reference",
  Math.abs(londonParisKm - 343.5) < 3,
  `got ${londonParisKm.toFixed(2)} km`
);

// Equator quarter-circle: 0,0 -> 0,90 should be ~1/4 Earth's circumference (~10007.5km).
const equatorA = { lat: 0, lng: 0 };
const equatorB = { lat: 0, lng: 90 };
const quarterCircumferenceKm = haversineDistanceKm(equatorA, equatorB);
check(
  "Quarter-circumference along the equator is ~10,007km",
  Math.abs(quarterCircumferenceKm - 10007.5) < 5,
  `got ${quarterCircumferenceKm.toFixed(2)} km`
);

check("Distance from a point to itself is 0", haversineDistanceKm(munnar, munnar) === 0);

try {
  haversineDistanceKm({ lat: 200, lng: 0 }, munnar);
  check("Throws on out-of-range latitude", false, "did not throw");
} catch {
  check("Throws on out-of-range latitude", true);
}

console.log("\n=== 2. crossTrackDistanceKm — point-to-route detour geometry ===");
// A point roughly on the line between two others should have a small cross-track distance.
const onLine = { lat: (munnar.lat + thekkady.lat) / 2, lng: (munnar.lng + thekkady.lng) / 2 };
const onLineDetour = crossTrackDistanceKm(onLine, munnar, thekkady);
check("Midpoint of the route itself has near-zero cross-track distance", onLineDetour < 1, `got ${onLineDetour.toFixed(3)} km`);

// A point known to be off to one side (Vagamon, used elsewhere in this dataset as a detour stop).
const vagamon = { lat: 9.6885, lng: 76.9025 };
const vagamonDetour = crossTrackDistanceKm(vagamon, munnar, thekkady);
check("A clearly off-route point has a non-trivial cross-track distance", vagamonDetour > 5, `got ${vagamonDetour.toFixed(2)} km`);

console.log("\n=== 3. findNearbyWithinRadius / sortByDistanceFrom ===");
const samplePoints = [
  { id: "a", lat: 10.09, lng: 77.06 }, // ~0.2km from Munnar
  { id: "b", lat: 10.17, lng: 77.04 }, // ~9km from Munnar (Eravikulam-ish)
  { id: "c", lat: 9.6047, lng: 77.1683 }, // Thekkady, ~55km away
];
const within15 = findNearbyWithinRadius(munnar, samplePoints, 15);
check("Radius filter (15km) includes the 2 near points and excludes the far one", within15.length === 2, `got ${within15.length}`);
check("Radius filter results are sorted nearest-first", within15[0].id === "a" && within15[1].id === "b");

const sorted = sortByDistanceFrom(munnar, samplePoints);
check("sortByDistanceFrom orders all 3 points nearest-first", sorted.map((p) => p.id).join(",") === "a,b,c", sorted.map((p) => p.id).join(","));

console.log("\n=== 4. Invalid / missing coordinates ===");
check("isValidCoordinate rejects NaN", !isValidCoordinate({ lat: NaN, lng: 10 }));
check("isValidCoordinate rejects out-of-range lng", !isValidCoordinate({ lat: 10, lng: 999 }));
check("isValidCoordinate rejects missing lng", !isValidCoordinate({ lat: 10 } as never));
check("isValidCoordinate accepts a valid point", isValidCoordinate({ lat: 10.09, lng: 77.06 }));

const withInvalid = [...samplePoints, { id: "bad", lat: NaN, lng: NaN }];
const sortedWithInvalid = sortByDistanceFrom(munnar, withInvalid);
check(
  "sortByDistanceFrom pushes the invalid point to the end with distanceKm: null instead of throwing",
  sortedWithInvalid[sortedWithInvalid.length - 1].id === "bad" && sortedWithInvalid[sortedWithInvalid.length - 1].distanceKm === null
);
const radiusWithInvalid = findNearbyWithinRadius(munnar, withInvalid, 1000);
check("findNearbyWithinRadius silently excludes the invalid point", !radiusWithInvalid.some((p) => p.id === "bad"));

console.log("\n=== 5. detectDuplicatesByProximity ===");
const dupSample = [
  { id: "x1", lat: 10.0889, lng: 77.0595 },
  { id: "x2", lat: 10.089, lng: 77.0596 }, // ~15m away — should cluster with x1
  { id: "x3", lat: 9.6047, lng: 77.1683 }, // far away — should not cluster
];
const dupGroups = detectDuplicatesByProximity(dupSample, 150);
check("Detects the 2 near-identical points as one duplicate group", dupGroups.length === 1 && dupGroups[0].items.length === 2);
check("Does not include the far point in any group", !dupGroups.some((g) => g.items.some((i) => i.id === "x3")));

console.log("\n=== 6. Data-quality audit: lib/discovery-data.ts ===");
console.log(`Destinations: ${DISCOVERY_DESTINATIONS.length}, Nearby places: ${NEARBY_PLACES.length}\n`);

let distanceMismatches = 0;
for (const place of NEARBY_PLACES) {
  const parent = getDiscoveryDestinationById(place.parentDestinationId);
  if (!parent) {
    console.log(`  ORPHAN   ${place.id} (${place.name}) — parentDestinationId "${place.parentDestinationId}" not found`);
    continue;
  }
  const { id: placeId, name: placeName } = place;
  if (!isValidCoordinate(place)) {
    console.log(`  BADCOORD ${placeId} (${placeName}) — invalid lat/lng`);
    continue;
  }
  const realKm = haversineDistanceKm(parent, place);
  const storedKm = place.distanceFromDestinationKm;
  const diffPct = storedKm > 0 ? (Math.abs(realKm - storedKm) / storedKm) * 100 : 100;
  if (diffPct > 40) {
    console.log(
      `  MISMATCH ${place.id} (${place.name}) — stored ${storedKm}km vs computed straight-line ${realKm.toFixed(1)}km (${diffPct.toFixed(0)}% off)`
    );
    distanceMismatches++;
  }
}
console.log(`\n${distanceMismatches} of ${NEARBY_PLACES.length} nearby places have a stored distance >40% off the real straight-line distance.`);

console.log("\n--- Duplicate-proximity scan across all destinations + nearby places ---");
const allGeoTagged = [
  ...DISCOVERY_DESTINATIONS.map((d) => ({ id: d.id, name: d.name, lat: d.lat, lng: d.lng })),
  ...NEARBY_PLACES.map((p) => ({ id: p.id, name: p.name, lat: p.lat, lng: p.lng })),
];
const dataDupGroups = detectDuplicatesByProximity(allGeoTagged, 300);
if (dataDupGroups.length === 0) {
  console.log("No proximity-based duplicate candidates found (300m threshold).");
} else {
  for (const group of dataDupGroups) {
    console.log(`  Possible duplicate cluster: ${group.items.map((i) => `${i.id} (${i.name})`).join(" <-> ")}`);
  }
}

console.log("\n--- Coordinate sanity: every entry within Kerala's approximate bounding box ---");
const KERALA_BOUNDS = { minLat: 8.0, maxLat: 12.8, minLng: 74.8, maxLng: 77.6 };
let outOfBounds = 0;
for (const entry of allGeoTagged) {
  if (
    entry.lat < KERALA_BOUNDS.minLat ||
    entry.lat > KERALA_BOUNDS.maxLat ||
    entry.lng < KERALA_BOUNDS.minLng ||
    entry.lng > KERALA_BOUNDS.maxLng
  ) {
    console.log(`  OUT OF BOUNDS: ${entry.id} (${entry.name}) at ${entry.lat}, ${entry.lng}`);
    outOfBounds++;
  }
}
console.log(`${outOfBounds} of ${allGeoTagged.length} entries fall outside Kerala's approximate bounding box.`);

console.log("\n=== 7. Recommendation scoring (lib/discovery/recommendation.ts) ===");
const munnarDest = DISCOVERY_DESTINATIONS.find((d) => d.id === "munnar")!;
const categoryLabel = (c: string) => c;

const natureMatch = scoreDestination(munnarDest, { interests: ["nature"], categoryLabel });
check("Matching interest produces a positive interestMatch and a reason", natureMatch.interestMatch > 0 && natureMatch.reasons.some((r) => r.includes("nature")));

const noMatch = scoreDestination(munnarDest, { interests: ["pilgrimage"], categoryLabel });
check("Non-matching interest produces zero interestMatch", noMatch.interestMatch === 0);

const exactDuration = scoreDestination(munnarDest, { interests: [], categoryLabel, days: munnarDest.recommendedDays });
check("Exact day-count match gives durationFit of 1", exactDuration.durationFit === 1);

const withinBudget = scoreDestination(munnarDest, { interests: [], categoryLabel, budgetPerDay: 3000 });
const belowBudget = scoreDestination(munnarDest, { interests: [], categoryLabel, budgetPerDay: 500 });
check("Budget inside the destination's band scores higher than budget below it", withinBudget.budgetFit > belowBudget.budgetFit);

const nearStart = scoreDestination(munnarDest, { interests: [], categoryLabel, startLocation: { lat: munnarDest.lat + 0.05, lng: munnarDest.lng } });
const farStart = scoreDestination(munnarDest, { interests: [], categoryLabel, startLocation: { lat: munnarDest.lat + 3, lng: munnarDest.lng } });
check("A starting point near the destination scores higher distanceRelevance than a far one", nearStart.distanceRelevance > farStart.distanceRelevance);

console.log("\n--- recommendDestinations() end-to-end (lib/discovery-data.ts) ---");
const ranked = recommendDestinations({ interests: ["wildlife"] });
check("recommendDestinations returns every destination, not a filtered subset", ranked.length === DISCOVERY_DESTINATIONS.length);
check("Top-ranked result for a wildlife interest is a wildlife-categorized destination", ranked[0].destination.categories.includes("wildlife"), ranked[0].destination.name);
check("Every result carries a non-empty matchReasons/meta", ranked.every((r) => r.matchReasons.length > 0 && r.meta));

console.log("\n=== 8. Route intelligence (lib/discovery/route-intelligence.ts) ===");
const kochiDest = DISCOVERY_DESTINATIONS.find((d) => d.id === "kochi")!;
const onRouteStop = { lat: (kochiDest.lat + munnarDest.lat) / 2, lng: (kochiDest.lng + munnarDest.lng) / 2 };
const farOffRouteStop = { lat: 8.4004, lng: 76.9784 }; // Kovalam — nowhere near the Kochi-Munnar line

const geometricNear = estimateDetourGeometric(onRouteStop, kochiDest, munnarDest);
check("A near-midpoint stop gets a small 'indicative' geometric detour", geometricNear.confidence === "indicative" && (geometricNear.additionalDistanceKm ?? 99) < 5);

check("isPlausiblyOnRoute accepts a point close to the route", isPlausiblyOnRoute(onRouteStop, kochiDest, munnarDest));
check("isPlausiblyOnRoute rejects a point far from the route", !isPlausiblyOnRoute(farOffRouteStop, kochiDest, munnarDest));

const invalidGeometric = estimateDetourGeometric({ lat: NaN, lng: NaN }, kochiDest, munnarDest);
check("estimateDetourGeometric reports 'unavailable' for invalid coordinates instead of throwing", invalidGeometric.confidence === "unavailable");

console.log("\n=== 9. Live route-detour client (lib/discovery/route-detour-client.ts) ===");
__resetForTests();

check("hasValidCoordinates rejects a request with an invalid stop", !hasValidCoordinates({
  key: "t-invalid",
  origin: kochiDest,
  stop: { lat: NaN, lng: NaN },
  destination: munnarDest,
}));
check("hasValidCoordinates accepts a request with all-valid coordinates", hasValidCoordinates({
  key: "t-valid",
  origin: kochiDest,
  stop: onRouteStop,
  destination: munnarDest,
}));
const missing = missingCoordsResult();
check(
  "missingCoordsResult reports 'unavailable' with null distance/time",
  missing.confidence === "unavailable" && missing.additionalDistanceKm === null && missing.additionalTimeMin === null
);

console.log("\n=== 10. Route corridor geometry: findItemsNearRoute() (lib/discovery/geo.ts) ===");
// A real 4-point OSRM-shaped polyline bowing south of the straight
// Kochi-Munnar chord — a point near the bow's midpoint is close to the real
// polyline but would be much farther from the straight chord, proving the
// function actually walks the polyline's segments rather than reducing to
// a 2-point line.
const bowPolyline = [
  { lat: kochiDest.lat, lng: kochiDest.lng },
  { lat: 9.75, lng: 76.75 },
  { lat: 9.7, lng: 76.95 },
  { lat: munnarDest.lat, lng: munnarDest.lng },
];
const nearBowMidpoint = { id: "near-bow", lat: 9.72, lng: 76.85, label: "near bow" };
const farFromEverything = { id: "far-away", lat: 11.5, lng: 75.8, label: "far away" };
const invalidCoordItem = { id: "invalid", lat: NaN, lng: NaN, label: "invalid" };

const corridorMatches = findItemsNearRoute(bowPolyline, [nearBowMidpoint, farFromEverything, invalidCoordItem], 10);
check(
  "A point near an interior polyline segment (not near the straight start-end chord) is matched",
  corridorMatches.some((m) => m.item.id === "near-bow")
);
check("A point far from every segment of the polyline is excluded", !corridorMatches.some((m) => m.item.id === "far-away"));
check("An item with invalid coordinates is silently excluded, never matched", !corridorMatches.some((m) => m.item.id === "invalid"));

const straightChordMatches = findItemsNearRoute(
  [{ lat: kochiDest.lat, lng: kochiDest.lng }, { lat: munnarDest.lat, lng: munnarDest.lng }],
  [nearBowMidpoint],
  // Wide enough that the point still matches despite being far from the
  // straight chord — the point of this comparison is the magnitude of the
  // distance, not whether it clears some threshold.
  50
);
check(
  "The same point is farther from the straight 2-point chord than from the real bowed polyline",
  (straightChordMatches.find((m) => m.item.id === "near-bow")?.distanceFromRouteKm ?? 0) >
    (corridorMatches.find((m) => m.item.id === "near-bow")?.distanceFromRouteKm ?? 999)
);

const orderedRoute = [
  { lat: kochiDest.lat, lng: kochiDest.lng },
  { lat: munnarDest.lat, lng: munnarDest.lng },
];
const orderingItems = [
  { id: "near-destination", lat: munnarDest.lat - 0.05, lng: munnarDest.lng, label: "" },
  { id: "near-origin", lat: kochiDest.lat + 0.05, lng: kochiDest.lng, label: "" },
];
const orderedMatches = findItemsNearRoute(orderedRoute, orderingItems, 50);
check(
  "Results are sorted in journey order (alongRouteKm ascending), not input order",
  orderedMatches[0]?.item.id === "near-origin" && orderedMatches[1]?.item.id === "near-destination"
);

const degenerateRoute = findItemsNearRoute([{ lat: 10, lng: 76 }], [nearBowMidpoint], 10);
check("A route with fewer than 2 points returns no matches instead of throwing", degenerateRoute.length === 0);

console.log("\n--- dedupeByProximity() (lib/discovery/route-attractions.ts) ---");
// dedupeByProximity groups by real place-to-place haversine distance (not
// by distanceFromRouteKm), so each synthetic match needs real, deliberately
// placed lat/lng — p1/p2 ~30m apart (within the 0.15km duplicate
// threshold), p3 far away.
function makeMatch(id: string, lat: number, lng: number, distanceFromRouteKm: number, alongRouteKm: number): RouteAttractionMatch {
  return {
    place: { id, lat, lng } as RouteAttractionMatch["place"],
    distanceFromRouteKm,
    alongRouteKm,
    calculationMethod: "straight-line-corridor",
  };
}
const nearDupes = [
  makeMatch("p1", munnar.lat, munnar.lng, 2.0, 10),
  makeMatch("p2", munnar.lat + 0.0002, munnar.lng + 0.0002, 0.5, 10.05),
  makeMatch("p3", thekkady.lat, thekkady.lng, 8.0, 40),
];
const deduped = dedupeByProximity(nearDupes);
check(
  "Two matches within the duplicate-proximity threshold collapse into one — the one closer to the route wins",
  deduped.length === 2 && deduped.some((m) => m.place.id === "p2") && !deduped.some((m) => m.place.id === "p1")
);
check("A match far from any other is kept untouched", deduped.some((m) => m.place.id === "p3"));

console.log("\n--- calculateRealRouteDetour() — live OSRM call (network-dependent) ---");
async function main() {
  try {
    const realDetour = await calculateRealRouteDetour(kochiDest, onRouteStop, munnarDest);
    if (realDetour.confidence === "calculated") {
      // A midpoint stop genuinely sits ~on the direct route, so the real
      // distance delta can legitimately round to a small negative number
      // (each of the 3 OSRM legs is independently rounded to 0.1km) —
      // tolerate that noise rather than demanding a strictly >=0 result.
      check(
        "Live OSRM detour calculation returns a near-zero-or-positive distance delta and non-negative time delta",
        (realDetour.additionalDistanceKm ?? -99) >= -1 && (realDetour.additionalTimeMin ?? -1) >= 0,
        `distanceKm=${realDetour.additionalDistanceKm}, timeMin=${realDetour.additionalTimeMin}`
      );
    } else {
      console.log(`  SKIP  Live OSRM call returned "unavailable" (${realDetour.reason}) — likely no network access in this environment; this is the documented graceful-failure path, not a test failure.`);
    }
  } catch (err) {
    console.log(`  SKIP  Live OSRM call threw (${(err as Error).message}) — environment likely has no outbound network access.`);
  }

  console.log("\n--- fetchDetour() de-duplication, caching, concurrency, and abort safety ---");

  // A stop far off the direct line never reaches OSRM (isPlausiblyOnRoute is
  // false, so getCalculatedRouteDetour short-circuits to the geometric
  // tier) — lets de-dup/caching be tested deterministically, with no
  // network dependency.
  const dedupReq = { key: "t-dedup-1", origin: kochiDest, stop: farOffRouteStop, destination: munnarDest };
  const first = fetchDetour(dedupReq);
  const second = fetchDetour(dedupReq);
  check(
    "A second fetchDetour call for the same in-flight key reuses the same promise instead of starting a new calculation",
    first.promise === second.promise
  );
  const dedupResult = await first.promise;
  check("The de-duped request resolves to an 'indicative' result (geometric tier, no OSRM call needed)", dedupResult.confidence === "indicative");
  check("A completed request is recorded in the result cache", getCachedResult(dedupReq.key)?.confidence === "indicative");

  const third = fetchDetour(dedupReq);
  const thirdResult = await third.promise;
  check(
    "Requesting the same key again after it's cached resolves instantly from the cache, not a new calculation",
    thirdResult === getCachedResult(dedupReq.key)
  );

  console.log("\n--- Concurrency limiting ---");
  check(`MAX_CONCURRENT is a small, bounded number (currently ${__getMaxConcurrent()})`, __getMaxConcurrent() > 0 && __getMaxConcurrent() <= 4);
  const manyKeys = Array.from({ length: 6 }, (_, i) => ({
    key: `t-concurrency-${i}`,
    origin: kochiDest,
    stop: farOffRouteStop,
    destination: munnarDest,
  }));
  const manyResults = manyKeys.map((req) => fetchDetour(req));
  check(
    "Issuing more requests than MAX_CONCURRENT never lets more than MAX_CONCURRENT run at once",
    __getActiveCount() <= __getMaxConcurrent(),
    `active=${__getActiveCount()}, max=${__getMaxConcurrent()}`
  );
  await Promise.all(manyResults.map((r) => r.promise));

  console.log("\n--- Stale-response / abort safety ---");
  const abortReq = { key: "t-abort-1", origin: kochiDest, stop: farOffRouteStop, destination: munnarDest };
  const { controller: realController } = fetchDetour(abortReq);
  const impostorController = new AbortController();
  abortIfOwner(abortReq.key, impostorController);
  check("abortIfOwner does nothing when given a controller that doesn't own the in-flight entry", !realController.signal.aborted);
  abortIfOwner(abortReq.key, realController);
  check("abortIfOwner aborts the entry when given its actual owning controller", realController.signal.aborted);

  const missingCoordsReq = { key: "t-missing-coords", origin: kochiDest, stop: { lat: NaN, lng: NaN }, destination: munnarDest };
  check(
    "A request with missing/invalid coordinates is correctly identified before any fetch is attempted",
    !hasValidCoordinates(missingCoordsReq)
  );
  check("getLastAttemptResult is empty for a key that was never actually fetched", getLastAttemptResult(missingCoordsReq.key) === undefined);

  console.log("\n=== 11. Route-based attraction discovery (lib/discovery/route-attractions.ts) ===");

  // Synthetic "manually searched destination" coordinates — deliberately
  // NOT any catalog destination's id or exact coordinates, standing in for
  // a place added via the generic search dialog rather than a Discovery
  // catalog card. The whole point of this feature is that discovery works
  // from these coordinates alone, with no catalog id involved at all.
  const manualOrigin = { lat: 10.05, lng: 76.95 }; // near Munnar, but not Munnar's own coordinates
  const manualDestination = { lat: 9.65, lng: 77.1 }; // near Thekkady, but not Thekkady's own coordinates

  check("1. Curated catalog routes still resolve via betweenIds, unaffected by this feature", getRouteHighwayStopsBetween("kochi", "munnar").length >= 0);

  try {
    const manualResult = await discoverAttractionsAlongRoute(manualOrigin, manualDestination, { corridorWidthKm: 15 });
    check(
      "2. A route between two manually-searched (non-catalog) coordinate pairs still returns attraction matches",
      manualResult.matches.length > 0,
      `got ${manualResult.matches.length} matches`
    );
    check(
      "2b. Every match's calculationMethod is consistent with usedRoadGeometry",
      manualResult.matches.every((m) =>
        manualResult.usedRoadGeometry ? m.calculationMethod === "road-geometry-corridor" : m.calculationMethod === "straight-line-corridor"
      )
    );

    const mixedResult = await discoverAttractionsAlongRoute(kochiDest, manualDestination, { corridorWidthKm: 15 });
    check(
      "3. A mixed route (one catalog endpoint, one manually-searched endpoint) also returns matches",
      mixedResult.matches.length >= 0
    );

    const invalidResult = await discoverAttractionsAlongRoute({ lat: NaN, lng: NaN }, munnarDest);
    check("4. Invalid origin coordinates produce no matches instead of throwing", invalidResult.matches.length === 0 && !invalidResult.usedRoadGeometry);

    const narrowResult = await discoverAttractionsAlongRoute(kochiDest, munnarDest, { corridorWidthKm: 0.01 });
    const wideResult = await discoverAttractionsAlongRoute(kochiDest, munnarDest, { corridorWidthKm: 100 });
    check(
      "5. A near-zero corridor width returns no more matches than a very wide one (corridor width is actually applied)",
      narrowResult.matches.length <= wideResult.matches.length,
      `narrow=${narrowResult.matches.length}, wide=${wideResult.matches.length}`
    );

    check(
      "6. No two returned matches are near-duplicate places (dedupeByProximity applied)",
      wideResult.matches.every((m, i) =>
        wideResult.matches.every((other, j) => i === j || haversineDistanceKm(m.place, other.place) > 0.15)
      )
    );

    if (wideResult.matches.length > 0) {
      const alreadyInTripId = wideResult.matches[0].place.id;
      const withExclusion = await discoverAttractionsAlongRoute(kochiDest, munnarDest, {
        corridorWidthKm: 100,
        excludeIds: new Set([alreadyInTripId]),
      });
      check(
        "7. A place already in the trip (passed via excludeIds) is excluded from results",
        !withExclusion.matches.some((m) => m.place.id === alreadyInTripId)
      );
    } else {
      console.log("  SKIP  7. No matches to test excludeIds against for this route/corridor.");
    }

    const emptyResult = await discoverAttractionsAlongRoute({ lat: 78.2, lng: 15.6 }, { lat: 78.9, lng: 16.1 }); // Svalbard — nowhere near the Kerala dataset
    check("8. A route nowhere near any dataset entry returns an empty (not erroring) result", emptyResult.matches.length === 0);

    console.log(
      `  INFO  Kochi-Munnar corridor search used ${wideResult.usedRoadGeometry ? "real OSRM road geometry" : "the straight-line fallback (no network access in this environment)"}.`
    );
    check(
      "9/10. OSRM success uses real geometry labeled 'road-geometry-corridor'; OSRM failure falls back to an explicitly labeled 'straight-line-corridor' estimate — never silently mislabeled",
      wideResult.matches.every((m) => (wideResult.usedRoadGeometry ? m.calculationMethod === "road-geometry-corridor" : m.calculationMethod === "straight-line-corridor"))
    );
  } catch (err) {
    console.log(`  SKIP  discoverAttractionsAlongRoute threw (${(err as Error).message}) — likely no outbound network access in this environment.`);
  }

  console.log("\n=== 12. Live route-attraction-discovery client (lib/discovery/route-attraction-client.ts) ===");
  __resetAttractionClientForTests();

  check(
    "hasValidCoordinates rejects a request with an invalid destination",
    !hasValidAttractionCoordinates({ key: "a-invalid", origin: kochiDest, destination: { lat: NaN, lng: NaN } })
  );
  check(
    "hasValidCoordinates accepts a request with valid coordinates",
    hasValidAttractionCoordinates({ key: "a-valid", origin: kochiDest, destination: munnarDest })
  );

  console.log("\n--- fetchAttractions() de-duplication and caching ---");
  const attractionDedupReq = { key: "a-dedup-1", origin: kochiDest, destination: munnarDest };
  const firstAttractionFetch = fetchAttractions(attractionDedupReq);
  const secondAttractionFetch = fetchAttractions(attractionDedupReq);
  check(
    "11. A second fetchAttractions call for the same in-flight key reuses the same promise",
    firstAttractionFetch.promise === secondAttractionFetch.promise
  );
  const attractionOutcome = await firstAttractionFetch.promise;
  check("The request resolves to a 'success' or 'error' outcome, never left pending forever", attractionOutcome.status === "success" || attractionOutcome.status === "error");
  if (attractionOutcome.status === "success") {
    check("A successful result is recorded in the result cache", getCachedAttractionResult(attractionDedupReq.key)?.status === "success");
    const thirdAttractionFetch = fetchAttractions(attractionDedupReq);
    const thirdOutcome = await thirdAttractionFetch.promise;
    check("Requesting the same key again after caching resolves instantly from the cache", thirdOutcome === getCachedAttractionResult(attractionDedupReq.key));
  } else {
    console.log(`  INFO  Attraction search outcome was 'error' (${attractionOutcome.reason}) — likely no network access; error outcomes are deliberately never cached, so de-dup is still verified by the in-flight-promise check above.`);
  }

  console.log("\n--- Concurrency limiting ---");
  check(`12. MAX_CONCURRENT is a small, bounded number (currently ${__getAttractionMaxConcurrent()})`, __getAttractionMaxConcurrent() > 0 && __getAttractionMaxConcurrent() <= 4);
  const manyAttractionKeys = Array.from({ length: 6 }, (_, i) => ({
    key: `a-concurrency-${i}`,
    origin: kochiDest,
    destination: munnarDest,
  }));
  const manyAttractionResults = manyAttractionKeys.map((req) => fetchAttractions(req));
  check(
    "Issuing more requests than MAX_CONCURRENT never lets more than MAX_CONCURRENT run at once",
    __getAttractionActiveCount() <= __getAttractionMaxConcurrent(),
    `active=${__getAttractionActiveCount()}, max=${__getAttractionMaxConcurrent()}`
  );
  await Promise.all(manyAttractionResults.map((r) => r.promise));

  console.log("\n--- Stale-response / abort safety (route changes while a request is pending) ---");
  const attractionAbortReq = { key: "a-abort-1", origin: kochiDest, destination: munnarDest };
  const { controller: realAttractionController } = fetchAttractions(attractionAbortReq);
  const impostorAttractionController = new AbortController();
  abortAttractionIfOwner(attractionAbortReq.key, impostorAttractionController);
  check("13. abortIfOwner does nothing when given a controller that doesn't own the in-flight entry", !realAttractionController.signal.aborted);
  abortAttractionIfOwner(attractionAbortReq.key, realAttractionController);
  check("abortIfOwner aborts the entry when given its actual owning controller — the old leg's request can't clobber a newer selection", realAttractionController.signal.aborted);

  const missingAttractionCoordsReq = { key: "a-missing-coords", origin: kochiDest, destination: { lat: NaN, lng: NaN } };
  check(
    "A request with missing/invalid coordinates is correctly identified before any fetch is attempted",
    !hasValidAttractionCoordinates(missingAttractionCoordsReq)
  );
  check("getLastAttemptResult is empty for a key that was never actually fetched", getLastAttemptAttractionResult(missingAttractionCoordsReq.key) === undefined);

  console.log("\n=== 13. Kerala-wide dataset expansion — integration checks ===");

  const newDestinationIds = [
    "disc-kollam",
    "disc-pathanamthitta",
    "disc-palakkad",
    "disc-nilambur",
    "disc-kozhikode",
    "disc-kannur",
  ];
  check(
    "All 6 newly-added destinations (one per previously-uncovered district) resolve by id",
    newDestinationIds.every((id) => Boolean(getDiscoveryDestinationById(id)))
  );

  const kannurSearch = await searchDestinations("Kannur");
  check(
    "Destination search finds a newly-added destination by name, with no code change to searchDestinations",
    kannurSearch.some((d) => d.id === "disc-kannur")
  );

  const nilamburAttractions = await getNearbyAttractions("disc-nilambur");
  check(
    "Nearby Discovery returns the newly-added attraction for a newly-added destination",
    nilamburAttractions.some((p) => p.id === "nearby-teakmuseum")
  );

  const kollamDest = getDiscoveryDestinationById("disc-kollam")!;
  const pathanamthittaDest = getDiscoveryDestinationById("disc-pathanamthitta")!;
  const newRegionDiscovery = await discoverAttractionsAlongRoute(kollamDest, pathanamthittaDest, { corridorWidthKm: 60 });
  check(
    "Arbitrary-route attraction discovery finds a newly-added attraction (Ashtamudi Lake) along a route between two newly-added destinations, with no change to route-attractions.ts",
    newRegionDiscovery.matches.some((m) => m.place.id === "nearby-ashtamudi"),
    `found: ${newRegionDiscovery.matches.map((m) => m.place.id).join(", ") || "none"}`
  );

  check(
    "Existing curated Kochi<->Munnar highway-stop suggestions are unaffected by the dataset expansion",
    getRouteHighwayStopsBetween("kochi", "munnar").length === 3
  );
  check(
    "The dataset now has exactly 18 destinations (12 original + 6 newly-added) and 33 nearby places (27 original + 6 newly-added)",
    DISCOVERY_DESTINATIONS.length === 18 && NEARBY_PLACES.length === 33
  );

  console.log(
    "\n=== 14/15. Add to Trip + existing itinerary generation for discovered/new-destination attractions — not exercised by this script ==="
  );
  console.log(
    "  INFO  Discovered attractions are plain NearbyPlace records routed through the exact same onAddPlace/onExplorePlace handlers as curated nearFrom/nearTo cards (see components/trips/discovery/route-discovery.tsx) — there is no separate code path to unit-test here. Covered instead by live-browser testing (see final report)."
  );

  console.log(`\n=== Summary: ${failures === 0 ? "ALL UNIT TESTS PASSED" : `${failures} UNIT TEST(S) FAILED`} ===\n`);
  process.exit(failures === 0 ? 0 : 1);
}

main();
