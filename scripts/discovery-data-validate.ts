/**
 * Discovery Engine — dataset validation + Kerala-wide coverage report.
 * Read-only: never modifies or deletes a record. Run with:
 *   npx tsx scripts/discovery-data-validate.ts
 *
 * Complements scripts/discovery-audit.ts (which covers geo-utility unit
 * tests and the OSRM/attraction-discovery pipeline) — this script is purely
 * about the mock dataset's own data quality: unique ids, duplicates,
 * coordinate validity, required fields, district/category whitelist
 * conformance, source/verification-status consistency, and per-district
 * geographic coverage. Intended to be re-run every time a new destination
 * or attraction is added, so data quality doesn't regress silently as the
 * catalogue grows.
 */
import {
  DISCOVERY_DESTINATIONS,
  NEARBY_PLACES,
  ROUTE_HIGHWAY_STOPS,
  DISCOVERY_CATEGORIES,
} from "../lib/discovery-data";
import { isValidCoordinate, haversineDistanceKm, detectDuplicatesByProximity } from "../lib/discovery/geo";
import type { DataStatus } from "../lib/discovery/types";

let issues = 0;
let warnings = 0;
function fail(label: string) {
  issues++;
  console.log(`  FAIL  ${label}`);
}
function warn(label: string) {
  warnings++;
  console.log(`  WARN  ${label}`);
}
function ok(label: string) {
  console.log(`  OK    ${label}`);
}

/** Kerala's 14 districts — the canonical geographic coverage framework.
 *  Dataset `district` fields are stored as "<District>, Kerala"; this list
 *  holds the bare district name. */
const KERALA_DISTRICTS = [
  "Thiruvananthapuram",
  "Kollam",
  "Pathanamthitta",
  "Alappuzha",
  "Kottayam",
  "Idukki",
  "Ernakulam",
  "Thrissur",
  "Palakkad",
  "Malappuram",
  "Kozhikode",
  "Wayanad",
  "Kannur",
  "Kasaragod",
];

function districtOf(raw: string): string {
  return raw.split(",")[0].trim();
}

const VALID_STATUSES: DataStatus[] = ["verified", "needs-review", "indicative", "unverified"];
const VALID_DESTINATION_CATEGORIES = new Set(DISCOVERY_CATEGORIES.map((c) => c.id));

function isWellFormedUrl(url: string): boolean {
  return /^https:\/\/[^\s"]+$/.test(url);
}

// ---------------------------------------------------------------------
// 1. Unique IDs
// ---------------------------------------------------------------------
console.log("\n=== 1. Unique IDs ===");
function checkUniqueIds(label: string, items: { id: string }[]) {
  const seen = new Map<string, number>();
  for (const item of items) seen.set(item.id, (seen.get(item.id) ?? 0) + 1);
  const dupes = [...seen.entries()].filter(([, count]) => count > 1);
  if (dupes.length === 0) {
    ok(`${label}: all ${items.length} ids unique`);
  } else {
    for (const [id, count] of dupes) fail(`${label}: id "${id}" used ${count} times`);
  }
}
checkUniqueIds("DISCOVERY_DESTINATIONS", DISCOVERY_DESTINATIONS);
checkUniqueIds("NEARBY_PLACES", NEARBY_PLACES);
checkUniqueIds("ROUTE_HIGHWAY_STOPS", ROUTE_HIGHWAY_STOPS);

// Cross-array id collisions matter too — the UI assumes a NearbyPlace id
// and a DiscoveryDestination id are never the same string (e.g. detail
// dialogs, excludeIds sets keyed only by id).
const destIds = new Set(DISCOVERY_DESTINATIONS.map((d) => d.id));
const crossCollisions = NEARBY_PLACES.filter((p) => destIds.has(p.id));
if (crossCollisions.length === 0) {
  ok("No NearbyPlace id collides with a DiscoveryDestination id");
} else {
  for (const p of crossCollisions) fail(`NearbyPlace id "${p.id}" collides with a DiscoveryDestination id`);
}

// ---------------------------------------------------------------------
// 2. Duplicate names and near-identical coordinates
// ---------------------------------------------------------------------
console.log("\n=== 2. Duplicate names / near-identical coordinates ===");
function checkDuplicateNames(label: string, items: { id: string; name: string }[]) {
  const byName = new Map<string, string[]>();
  for (const item of items) {
    const key = item.name.trim().toLowerCase();
    byName.set(key, [...(byName.get(key) ?? []), item.id]);
  }
  const dupes = [...byName.entries()].filter(([, ids]) => ids.length > 1);
  if (dupes.length === 0) {
    ok(`${label}: no exact-name duplicates`);
  } else {
    for (const [name, ids] of dupes) warn(`${label}: name "${name}" used by multiple records: ${ids.join(", ")}`);
  }
}
checkDuplicateNames("DISCOVERY_DESTINATIONS", DISCOVERY_DESTINATIONS);
checkDuplicateNames("NEARBY_PLACES", NEARBY_PLACES);

const allGeoTagged = [
  ...DISCOVERY_DESTINATIONS.map((d) => ({ id: d.id, name: d.name, lat: d.lat, lng: d.lng })),
  ...NEARBY_PLACES.map((p) => ({ id: p.id, name: p.name, lat: p.lat, lng: p.lng })),
];
const proximityGroups = detectDuplicatesByProximity(allGeoTagged, 300);
if (proximityGroups.length === 0) {
  ok("No near-identical-coordinate clusters (300m threshold)");
} else {
  for (const group of proximityGroups) {
    warn(`Possible duplicate/coincident records: ${group.items.map((i) => `${i.id} (${i.name})`).join(" <-> ")} — review manually, a destination legitimately sharing coordinates with its own flagship attraction is not an error`);
  }
}

// ---------------------------------------------------------------------
// 3. Coordinate validity
// ---------------------------------------------------------------------
console.log("\n=== 3. Coordinate validity ===");
function checkCoordinates(label: string, items: { id: string; name: string; lat: number; lng: number }[]) {
  // Explicit `: boolean` return annotation prevents TS from inferring a type
  // predicate from the negated isValidCoordinate call — without it, TS
  // narrows the "invalid" branch to `never` for any item type that is
  // already structurally a superset of GeoPoint.
  const invalid = items.filter((i): boolean => !isValidCoordinate(i));
  if (invalid.length === 0) {
    ok(`${label}: all ${items.length} records have valid lat/lng`);
  } else {
    for (const i of invalid) fail(`${label}: "${i.id}" (${i.name}) has invalid coordinates (${i.lat}, ${i.lng})`);
  }
}
checkCoordinates("DISCOVERY_DESTINATIONS", DISCOVERY_DESTINATIONS);
checkCoordinates("NEARBY_PLACES", NEARBY_PLACES);
checkCoordinates("ROUTE_HIGHWAY_STOPS", ROUTE_HIGHWAY_STOPS);

// ---------------------------------------------------------------------
// 4. Missing required fields
// ---------------------------------------------------------------------
console.log("\n=== 4. Missing required fields ===");
function requireNonEmpty(label: string, items: Record<string, unknown>[], fields: string[]) {
  let missingCount = 0;
  for (const item of items) {
    for (const field of fields) {
      const value = item[field];
      const empty = value === undefined || value === null || (typeof value === "string" && value.trim() === "") || (Array.isArray(value) && field !== "categories" && field !== "travelStyles" && field !== "companionFit" && field !== "highlights" && field !== "relatedPlaceIds" && field !== "attractions" && value.length === 0);
      if (empty) {
        fail(`${label}: "${item.id}" is missing required field "${field}"`);
        missingCount++;
      }
    }
  }
  if (missingCount === 0) ok(`${label}: no missing required fields among ${fields.join(", ")}`);
}
requireNonEmpty("DISCOVERY_DESTINATIONS", DISCOVERY_DESTINATIONS as unknown as Record<string, unknown>[], [
  "id",
  "name",
  "district",
  "image",
  "description",
  "categories",
  "bestTimeToVisit",
  "verificationStatus",
]);
requireNonEmpty("NEARBY_PLACES", NEARBY_PLACES as unknown as Record<string, unknown>[], [
  "id",
  "parentDestinationId",
  "name",
  "image",
  "category",
  "description",
  "recommendedDuration",
  "verificationStatus",
]);

// ---------------------------------------------------------------------
// 5. District assignments
// ---------------------------------------------------------------------
console.log("\n=== 5. District assignments ===");
const invalidDistricts = DISCOVERY_DESTINATIONS.filter((d) => !KERALA_DISTRICTS.includes(districtOf(d.district)));
if (invalidDistricts.length === 0) {
  ok(`All ${DISCOVERY_DESTINATIONS.length} destinations use one of Kerala's 14 canonical district names`);
} else {
  for (const d of invalidDistricts) fail(`"${d.id}" (${d.name}) has an unrecognized district: "${d.district}"`);
}

// ---------------------------------------------------------------------
// 6. Verification statuses
// ---------------------------------------------------------------------
console.log("\n=== 6. Verification statuses ===");
function checkStatuses(label: string, items: { id: string; verificationStatus: DataStatus }[]) {
  const invalid = items.filter((i) => !VALID_STATUSES.includes(i.verificationStatus));
  if (invalid.length === 0) {
    ok(`${label}: every verificationStatus is one of ${VALID_STATUSES.join("/")}`);
  } else {
    for (const i of invalid) fail(`${label}: "${i.id}" has an unsupported verificationStatus: "${i.verificationStatus}"`);
  }
}
checkStatuses("DISCOVERY_DESTINATIONS", DISCOVERY_DESTINATIONS);
checkStatuses("NEARBY_PLACES", NEARBY_PLACES);

// ---------------------------------------------------------------------
// 7. Missing source information for verified/needs-review records
// ---------------------------------------------------------------------
console.log("\n=== 7. Source information for verified / needs-review records ===");
function checkSources(label: string, items: { id: string; name: string; verificationStatus: DataStatus; dataSource?: string }[]) {
  const shouldHaveSource = items.filter((i) => i.verificationStatus === "verified" || i.verificationStatus === "needs-review");
  const missingSource = shouldHaveSource.filter((i) => !i.dataSource || i.dataSource.trim() === "");
  if (missingSource.length === 0) {
    ok(`${label}: all ${shouldHaveSource.length} "verified"/"needs-review" records cite a dataSource`);
  } else {
    for (const i of missingSource)
      warn(`${label}: "${i.id}" (${i.name}) is marked "${i.verificationStatus}" but has no dataSource recorded — this status is not currently backed by a citable check`);
  }
}
checkSources("DISCOVERY_DESTINATIONS", DISCOVERY_DESTINATIONS);
checkSources("NEARBY_PLACES", NEARBY_PLACES);

// ---------------------------------------------------------------------
// 8. Image URLs
// ---------------------------------------------------------------------
console.log("\n=== 8. Image URLs ===");
function checkImages(label: string, items: { id: string; image: string }[]) {
  const invalid = items.filter((i) => !isWellFormedUrl(i.image));
  if (invalid.length === 0) {
    ok(`${label}: all image URLs are well-formed https:// links`);
  } else {
    for (const i of invalid) fail(`${label}: "${i.id}" has a missing or malformed image URL: "${i.image}"`);
  }
  const counts = new Map<string, string[]>();
  for (const i of items) counts.set(i.image, [...(counts.get(i.image) ?? []), i.id]);
  const reused = [...counts.entries()].filter(([, ids]) => ids.length > 1);
  if (reused.length > 0) {
    warn(
      `${label}: ${reused.length} image URL(s) reused across ${reused.reduce((n, [, ids]) => n + ids.length, 0)} unrelated records (generic stock photos, not place-specific) — e.g. ${reused[0][1].join(", ")}`
    );
  }
}
checkImages("DISCOVERY_DESTINATIONS", DISCOVERY_DESTINATIONS);
checkImages("NEARBY_PLACES", NEARBY_PLACES);

// ---------------------------------------------------------------------
// 9. Category values
// ---------------------------------------------------------------------
console.log("\n=== 9. Category values ===");
const invalidDestCategories = DISCOVERY_DESTINATIONS.flatMap((d) =>
  d.categories.filter((c) => !VALID_DESTINATION_CATEGORIES.has(c)).map((c) => ({ id: d.id, category: c }))
);
if (invalidDestCategories.length === 0) {
  ok(`DISCOVERY_DESTINATIONS: every category is one of DISCOVERY_CATEGORIES's ${VALID_DESTINATION_CATEGORIES.size} defined ids`);
} else {
  for (const { id, category } of invalidDestCategories) fail(`"${id}" uses an undefined category: "${category}"`);
}

// NearbyPlace.category is a free-form string (no enum in the type system) —
// report categories actually in use so an outlier (typo, inconsistent
// casing) is visible, without hard-failing on a legitimately new category.
const nearbyCategoryUsage = new Map<string, number>();
for (const p of NEARBY_PLACES) nearbyCategoryUsage.set(p.category, (nearbyCategoryUsage.get(p.category) ?? 0) + 1);
console.log(`  INFO  NEARBY_PLACES.category is untyped (plain string) — ${nearbyCategoryUsage.size} distinct values in use:`);
for (const [cat, count] of [...nearbyCategoryUsage.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`          ${cat}: ${count}`);
}
warn("NearbyPlace.category has no enum/whitelist in lib/discovery-data.ts's type — a typo'd category would compile silently (see Phase 3 data-model recommendation in the final report)");

// ---------------------------------------------------------------------
// 10. Geographic coverage report (Kerala's 14 districts)
// ---------------------------------------------------------------------
console.log("\n=== 10. Geographic coverage — Kerala's 14 districts ===");
interface CoverageRow {
  district: string;
  destinations: number;
  attractions: number;
}
const coverage: CoverageRow[] = KERALA_DISTRICTS.map((district) => {
  const destsInDistrict = DISCOVERY_DESTINATIONS.filter((d) => districtOf(d.district) === district);
  const destIdsInDistrict = new Set(destsInDistrict.map((d) => d.id));
  const attractionsInDistrict = NEARBY_PLACES.filter((p) => destIdsInDistrict.has(p.parentDestinationId));
  return { district, destinations: destsInDistrict.length, attractions: attractionsInDistrict.length };
});

console.log("  District              Destinations  Attractions");
for (const row of coverage) {
  const flag = row.destinations === 0 ? "  <- NO COVERAGE" : row.destinations === 1 && row.attractions <= 1 ? "  <- thin coverage" : "";
  console.log(`  ${row.district.padEnd(20)}  ${String(row.destinations).padStart(10)}  ${String(row.attractions).padStart(11)}${flag}`);
}
const zeroCoverage = coverage.filter((r) => r.destinations === 0);
const thinCoverage = coverage.filter((r) => r.destinations > 0 && r.destinations === 1 && r.attractions <= 1);
console.log(`\n  ${zeroCoverage.length} of 14 districts have zero Discovery entries: ${zeroCoverage.map((r) => r.district).join(", ") || "none"}`);
console.log(`  ${thinCoverage.length} of 14 districts have only one destination and at most one attraction: ${thinCoverage.map((r) => r.district).join(", ") || "none"}`);

// Geographic clustering: how many attractions sit within 20km of each other
// in straight-line terms, regardless of district/destination grouping —
// surfaces dense clusters (e.g. Munnar) distinctly from literal duplicates
// (which section 2 already covers at a 300m threshold).
console.log("\n--- Geographic density (straight-line clusters within 20km, excluding true near-duplicates) ---");
const clusterCounts = new Map<string, number>();
for (const a of allGeoTagged) {
  let count = 0;
  for (const b of allGeoTagged) {
    if (a.id === b.id) continue;
    if (haversineDistanceKm(a, b) <= 20) count++;
  }
  clusterCounts.set(a.id, count);
}
const denseEntries = [...clusterCounts.entries()].filter(([, c]) => c >= 5).sort((a, b) => b[1] - a[1]);
if (denseEntries.length === 0) {
  console.log("  No entry has 5+ other entries within 20km.");
} else {
  for (const [id, count] of denseEntries.slice(0, 10)) {
    const name = allGeoTagged.find((e) => e.id === id)?.name ?? id;
    console.log(`  ${name} (${id}) has ${count} other dataset entries within 20km`);
  }
}

// ---------------------------------------------------------------------
console.log(
  `\n=== Summary: ${issues} FAIL(s), ${warnings} WARN(s) — ${issues === 0 ? "no hard data-integrity failures" : "hard failures found, review above"} ===\n`
);
process.exit(issues === 0 ? 0 : 1);
