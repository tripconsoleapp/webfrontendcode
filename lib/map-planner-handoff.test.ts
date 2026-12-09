/**
 * Isolated regression script for lib/map-planner-handoff.ts.
 *
 * The project has no test runner (no Jest/Vitest/etc. in package.json, and
 * no existing test or spec files) and this phase is not meant to install
 * one. This script instead exercises the real module directly, using only
 * the TypeScript compiler already present as a project devDependency.
 *
 * Run with (from the project root):
 *   npx tsc lib/map-planner-handoff.ts lib/map-planner-handoff.test.ts lib/geocoding.ts lib/listing-draft.ts lib/mock-trips.ts --outDir <scratch>/handoff-test-build --module commonjs --target es2020 --esModuleInterop --skipLibCheck
 *   node <scratch>/handoff-test-build/lib/map-planner-handoff.test.js
 *
 * A minimal in-memory sessionStorage is installed on globalThis.window
 * below, since this runs under plain Node rather than a browser/jsdom.
 */

type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

function makeMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => (store.has(key) ? (store.get(key) as string) : null),
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

function makeThrowingStorage(): StorageLike {
  return {
    getItem: () => {
      throw new Error("simulated getItem failure");
    },
    setItem: () => {
      throw new Error("simulated setItem failure");
    },
    removeItem: () => {
      throw new Error("simulated removeItem failure");
    },
  };
}

let currentStorage: StorageLike = makeMemoryStorage();
(globalThis as unknown as { window: unknown }).window = {
  get sessionStorage() {
    return currentStorage;
  },
};

// Imported after the window shim above is installed, so the module's own
// `typeof window === "undefined"` checks see a browser-like environment.
import {
  STORAGE_KEY,
  HandoffLocation,
  writeMapPlannerHandoff,
  readAndConsumeMapPlannerHandoff,
  clearMapPlannerHandoff,
  mergeMapPlannerDatesIntoBasics,
  validateHandoffInput,
} from "./map-planner-handoff";
import { getBasicsSummary, saveBasicsSummary, BasicsSummary, BasicsTripType } from "./listing-draft";

let passed = 0;
let failed = 0;

function reset() {
  currentStorage = makeMemoryStorage();
}

function check(label: string, condition: boolean, detail?: unknown) {
  if (condition) {
    passed++;
    console.log(`  PASS: ${label}`);
  } else {
    failed++;
    console.log(`  FAIL: ${label}${detail !== undefined ? ` -- ${JSON.stringify(detail)}` : ""}`);
  }
}

// Kochi (real Kerala coordinates, matching lib/geocoding.ts's bounded Nominatim results)
const kochi: HandoffLocation = { id: "popular-kochi", name: "Kochi", district: "Ernakulam", lat: 9.9312, lng: 76.2673 };
const munnar: HandoffLocation = { id: "popular-munnar", name: "Munnar", district: "Idukki", lat: 10.0889, lng: 77.0595 };
const alleppey: HandoffLocation = { id: "popular-alleppey", name: "Alleppey", district: "Alappuzha", lat: 9.4981, lng: 76.3388 };
// Outside the Kerala bounds used by isWithinKeralaBounds (lib/geocoding.ts)
const outsideKerala: HandoffLocation = { id: "far-away", name: "Mumbai", district: "Mumbai", lat: 19.076, lng: 72.8777 };

console.log("=== 1-3. Valid handoff creation, retrieval, order, and defaults ===");
reset();
{
  const result = writeMapPlannerHandoff({
    start: kochi,
    destinations: [munnar, alleppey],
    startDate: "2026-12-20",
    endDate: "2026-12-25",
  });
  check("write succeeds", result.status === "ok", result);

  const read = readAndConsumeMapPlannerHandoff();
  check("read succeeds", read.status === "ok", read);
  if (read.status === "ok") {
    check("start location preserved", read.handoff.start.id === kochi.id);
    check("destination order preserved (munnar first)", read.handoff.destinations[0]?.id === munnar.id);
    check("destination order preserved (alleppey second)", read.handoff.destinations[1]?.id === alleppey.id);
    check("destination count preserved", read.handoff.destinations.length === 2);
    check("default nights === 1 for every destination", read.handoff.destinations.every((d) => d.nights === 1));
    check("default overnight === true for every destination", read.handoff.destinations.every((d) => d.overnight === true));
    check("dates carried in envelope", read.handoff.startDate === "2026-12-20" && read.handoff.endDate === "2026-12-25");
  }
}

console.log("=== 4. Date merge preserves every unrelated BasicsSummary field ===");
reset();
{
  const existing: BasicsSummary = {
    tripName: "Sabarimala Pilgrimage",
    tripType: "group" as BasicsTripType,
    participantCount: 12,
    participantBreakdown: [{ label: "Adults", count: 12 }],
    startDate: "2026-01-01",
    endDate: "2026-01-02",
  };
  saveBasicsSummary(existing);
  const mergeResult = mergeMapPlannerDatesIntoBasics("2026-12-20", "2026-12-25");
  check("merge reports merged", mergeResult.status === "merged", mergeResult);
  const after = getBasicsSummary();
  check("tripName preserved", after?.tripName === "Sabarimala Pilgrimage");
  check("tripType preserved", after?.tripType === "group");
  check("participantCount preserved", after?.participantCount === 12);
  check("participantBreakdown preserved", JSON.stringify(after?.participantBreakdown) === JSON.stringify(existing.participantBreakdown));
  check("startDate overlaid", after?.startDate === "2026-12-20");
  check("endDate overlaid", after?.endDate === "2026-12-25");
}

console.log("=== 5. Invalid/incomplete dates do not overwrite existing dates ===");
reset();
{
  const existing: BasicsSummary = { tripName: "Existing Trip", participantCount: 4, startDate: "2026-05-01", endDate: "2026-05-10" };
  saveBasicsSummary(existing);

  const missingEnd = mergeMapPlannerDatesIntoBasics("2026-12-20", null);
  check("missing endDate => skipped", missingEnd.status === "skipped", missingEnd);
  check("BasicsSummary dates unchanged after missing endDate", getBasicsSummary()?.startDate === "2026-05-01" && getBasicsSummary()?.endDate === "2026-05-10");

  const impossible = mergeMapPlannerDatesIntoBasics("2026-02-30", "2026-03-01");
  check("impossible calendar date => skipped", impossible.status === "skipped", impossible);
  check("BasicsSummary dates still unchanged after impossible date", getBasicsSummary()?.startDate === "2026-05-01");
}

console.log("=== 6. endDate < startDate rejected by the merge ===");
reset();
{
  const existing: BasicsSummary = { tripName: "Existing Trip 2", participantCount: 2, startDate: "2026-06-01", endDate: "2026-06-05" };
  saveBasicsSummary(existing);
  const result = mergeMapPlannerDatesIntoBasics("2026-12-25", "2026-12-20");
  check("end<start => skipped", result.status === "skipped", result);
  check("BasicsSummary dates unchanged after end<start", getBasicsSummary()?.startDate === "2026-06-01" && getBasicsSummary()?.endDate === "2026-06-05");
}

console.log("=== 7. Invalid/unmatched destinations reject the whole handoff ===");
reset();
{
  const validation = validateHandoffInput({ start: kochi, destinations: [munnar, outsideKerala] });
  check("validateHandoffInput flags out-of-bounds destination", validation.valid === false && validation.reason.includes("Mumbai"), validation);

  const writeResult = writeMapPlannerHandoff({ start: kochi, destinations: [munnar, outsideKerala] });
  check("write rejects whole handoff when one destination is invalid", writeResult.status === "invalid", writeResult);

  const afterFailedWrite = readAndConsumeMapPlannerHandoff();
  check("nothing was partially written after a rejected handoff", afterFailedWrite.status === "absent", afterFailedWrite);

  const badStart = writeMapPlannerHandoff({ start: outsideKerala, destinations: [munnar] });
  check("write rejects handoff when start location is invalid", badStart.status === "invalid", badStart);
}

console.log("=== 8-9. One-shot consumption: a second read sees nothing ===");
reset();
{
  writeMapPlannerHandoff({ start: kochi, destinations: [munnar] });
  const first = readAndConsumeMapPlannerHandoff();
  check("first read succeeds", first.status === "ok", first);
  const second = readAndConsumeMapPlannerHandoff();
  check("second read (simulated refresh/back-navigation) sees absent", second.status === "absent", second);
  const third = readAndConsumeMapPlannerHandoff();
  check("third read still absent (stays consumed)", third.status === "absent", third);
}

console.log("=== 10a. Missing handoff data ===");
reset();
{
  const result = readAndConsumeMapPlannerHandoff();
  check("no stored handoff => absent", result.status === "absent", result);
}

console.log("=== 10b. Malformed handoff data ===");
reset();
{
  currentStorage.setItem(STORAGE_KEY, "{not valid json");
  const result = readAndConsumeMapPlannerHandoff();
  check("malformed JSON => invalid", result.status === "invalid", result);
  const again = readAndConsumeMapPlannerHandoff();
  check("malformed data cleared after first read (not reapplied)", again.status === "absent", again);
}
reset();
{
  currentStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, createdAt: new Date().toISOString() /* missing start/destinations */ }));
  const result = readAndConsumeMapPlannerHandoff();
  check("structurally incomplete envelope => invalid", result.status === "invalid", result);
}

console.log("=== 10c. Expired (stale) handoff data ===");
reset();
{
  const staleHandoff = {
    version: 1,
    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(), // 1 hour old > 30 min TTL
    start: kochi,
    destinations: [{ ...munnar, nights: 1, overnight: true }],
    startDate: "2026-12-20",
    endDate: "2026-12-25",
  };
  currentStorage.setItem(STORAGE_KEY, JSON.stringify(staleHandoff));
  const result = readAndConsumeMapPlannerHandoff();
  check("stale handoff (> 30 min old) => expired", result.status === "expired", result);
  const again = readAndConsumeMapPlannerHandoff();
  check("expired handoff cleared after first read", again.status === "absent", again);
}

console.log("=== 11. sessionStorage read/write/clear failures ===");
{
  currentStorage = makeThrowingStorage();
  const writeResult = writeMapPlannerHandoff({ start: kochi, destinations: [munnar] });
  check("write surfaces storage_error on setItem failure", writeResult.status === "storage_error", writeResult);

  const readResult = readAndConsumeMapPlannerHandoff();
  check("read surfaces storage_error on getItem failure", readResult.status === "storage_error", readResult);

  const clearResult = clearMapPlannerHandoff();
  check("clear returns false on removeItem failure (never throws)", clearResult === false, clearResult);
  reset();
}

console.log("=== Explicit clearMapPlannerHandoff() without reading ===");
reset();
{
  writeMapPlannerHandoff({ start: kochi, destinations: [munnar] });
  const cleared = clearMapPlannerHandoff();
  check("explicit clear reports success", cleared === true);
  const afterClear = readAndConsumeMapPlannerHandoff();
  check("handoff gone after explicit clear", afterClear.status === "absent", afterClear);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exitCode = 1;
}
