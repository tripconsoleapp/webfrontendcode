/**
 * Standalone sanity check for lib/plan/rush.ts's periodOverlapsRange() fix
 * (the Dec-Jan year-boundary bug). No test runner is wired up in this repo
 * (see package.json), so this mirrors the fixed function in plain JS and
 * asserts the 5 scenarios from the brief. Run: node scripts/test-rush.mjs
 *
 * Keep this in sync with the real implementation in lib/plan/rush.ts if
 * that function's logic changes.
 */

function periodOverlapsRange(period, start, end) {
  const years = new Set();
  for (const base of [start.getFullYear(), end.getFullYear()]) {
    years.add(base - 1);
    years.add(base);
    years.add(base + 1);
  }
  for (const year of years) {
    const periodStart = new Date(year, period.startMonth - 1, period.startDay);
    let periodEnd = new Date(year, period.endMonth - 1, period.endDay);
    if (periodEnd < periodStart) periodEnd = new Date(year + 1, period.endMonth - 1, period.endDay);
    if (periodStart <= end && periodEnd >= start) return true;
  }
  return false;
}

function d(iso) {
  return new Date(`${iso}T00:00:00`);
}

const winterPeriod = { startMonth: 12, startDay: 15, endMonth: 1, endDay: 10 }; // Dec 15 - Jan 10
const summerPeriod = { startMonth: 4, startDay: 1, endMonth: 4, endDay: 15 }; // Apr 1 - Apr 15 (inside one year)

const cases = [
  {
    name: "Jan 10-12 2026 inside a Dec15-Jan10 period (entirely in January)",
    period: winterPeriod,
    start: d("2026-01-10"),
    end: d("2026-01-12"),
    expect: true,
  },
  {
    name: "Dec 20-22 2026 inside the same winter period",
    period: winterPeriod,
    start: d("2026-12-20"),
    end: d("2026-12-22"),
    expect: true,
  },
  {
    name: "Jan 11-12 2026 — just past the period, should NOT match",
    period: winterPeriod,
    start: d("2026-01-11"),
    end: d("2026-01-12"),
    expect: false,
  },
  {
    name: "Trip crossing New Year's itself (Dec 30 2026 - Jan 4 2027)",
    period: winterPeriod,
    start: d("2026-12-30"),
    end: d("2027-01-04"),
    expect: true,
  },
  {
    name: "A period entirely inside one year (Apr 1-15) still works",
    period: summerPeriod,
    start: d("2026-04-05"),
    end: d("2026-04-08"),
    expect: true,
  },
];

let failures = 0;
for (const c of cases) {
  const got = periodOverlapsRange(c.period, c.start, c.end);
  const ok = got === c.expect;
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"} — ${c.name} (expected ${c.expect}, got ${got})`);
}

if (failures > 0) {
  console.error(`\n${failures} of ${cases.length} cases failed.`);
  process.exit(1);
}
console.log(`\nAll ${cases.length} cases passed.`);
