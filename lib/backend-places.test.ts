/** Plain script, like the other lib/*.test.ts files: compile with tsc, run with node. */
import { backendPlacesFor, NEARBY_KM } from "./backend-places";

let passed = 0;
let failed = 0;
function check(label: string, condition: boolean, detail?: unknown) {
  if (condition) passed++;
  else {
    failed++;
    console.log(`  FAIL: ${label}`, detail ?? "");
  }
}

const first = (id: string, lat?: number, lng?: number) => backendPlacesFor(id, { lat, lng })[0];

check("Fort Kochi uses Kochi", first("12345", 9.967569, 76.2421901)?.name === "Kochi");
check("Vypeen Beach uses Kochi", first("67890", 9.9727427, 76.2406412)?.name === "Kochi");
check("a nearby place has its distance", first("12345", 9.967569, 76.2421901)?.distanceKm > 1);
check("Echo Point uses Munnar", first("x", 10.0975, 77.1104)?.name === "Munnar");
check("Sivagiri Mutt uses Varkala", first("x", 8.7217, 76.7284)?.name === "Varkala");
check("a known town comes first, at 0 km", first("kochi", 9.9312, 76.2673)?.name === "Kochi" && first("kochi")?.distanceKm === 0);
check("a known town works without coordinates", backendPlacesFor("munnar")[0]?.name === "Munnar");
check("Alleppey is searched by both names", first("alleppey")?.searchNames.join() === "Alleppey,Alappuzha");
check("a shrine is searched by its town", first("sabarimala")?.searchNames.join() === "Sabarimala");
check("no town is listed twice", (() => {
  const names = backendPlacesFor("kochi").map((p) => p.name);
  return new Set(names).size === names.length;
})());
check("nothing beyond the limit", backendPlacesFor("x", { lat: 9.9676, lng: 76.2422 }).every((p) => p.distanceKm <= NEARBY_KM));
check("a place far from Kerala has none", backendPlacesFor("x", { lat: 12.9716, lng: 77.5946 }).length === 0);
check("an unknown place without coordinates has none", backendPlacesFor("x").length === 0);

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
