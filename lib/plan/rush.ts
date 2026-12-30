/**
 * Crowd advisory — checks a trip's chosen dates against each cart
 * destination's rushPeriods and suggests same-theme alternatives whose own
 * destination isn't also crowded on those dates.
 *
 * Deliberately separate from availability (stays/vehicles), which comes
 * from partners — this is a calendar-only heads-up, not a booking check.
 */

import { getDestination, PLACES } from "./data";
import type { Place, RushPeriod, TripDraft } from "./types";

/**
 * Checks every yearly instance of `period` that could possibly reach into
 * [start, end] — not just instances anchored to start/end's own year(s).
 * A period that crosses a year boundary (e.g. 15 Dec–10 Jan) has an
 * instance that STARTS the year before a trip entirely in January — e.g.
 * for a trip in Jan 2026, the relevant instance starts 15 Dec *2025*, not
 * 2026. Checking year-1/year/year+1 around both start and end covers that
 * (and every other boundary case) without needing to special-case which
 * side of the wrap the trip falls on.
 */
function periodOverlapsRange(period: RushPeriod, start: Date, end: Date): boolean {
  const years = new Set<number>();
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

export function overlappingRushPeriods(destinationId: string, startDate: string, endDate: string): RushPeriod[] {
  const dest = getDestination(destinationId);
  if (!dest) return [];
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  return dest.rushPeriods.filter((p) => periodOverlapsRange(p, start, end));
}

export interface RushAdvisory {
  destinationId: string;
  destinationName: string;
  matchedPeriods: RushPeriod[];
  /** This destination's cart places — removed when an alternative is added instead. */
  cartPlaceIds: string[];
  alternatives: Place[];
}

/** One advisory per crowded destination currently in the cart (not one per
 *  place — a destination contributing several cart places gets a single
 *  alert and a single pooled set of alternatives). */
export function getRushAdvisories(draft: TripDraft): RushAdvisory[] {
  if (!draft.startDate || !draft.endDate) return [];
  const startDate = draft.startDate;
  const endDate = draft.endDate;

  const cartPlaces = PLACES.filter((p) => draft.cart.includes(p.id));
  const byDestination = new Map<string, Place[]>();
  for (const p of cartPlaces) {
    const list = byDestination.get(p.destinationId) ?? [];
    list.push(p);
    byDestination.set(p.destinationId, list);
  }

  const advisories: RushAdvisory[] = [];
  for (const [destinationId, places] of byDestination) {
    const matched = overlappingRushPeriods(destinationId, startDate, endDate);
    if (matched.length === 0) continue;
    const dest = getDestination(destinationId);
    if (!dest) continue;

    const themes = new Set(places.flatMap((p) => p.themes));
    const alternatives = PLACES.filter((alt) => {
      if (alt.destinationId === destinationId) return false;
      if (draft.cart.includes(alt.id)) return false;
      if (!alt.themes.some((t) => themes.has(t))) return false;
      return overlappingRushPeriods(alt.destinationId, startDate, endDate).length === 0;
    })
      .sort((a, b) => {
        const score = (p: Place) => p.themes.filter((t) => themes.has(t)).length;
        return score(b) - score(a);
      })
      .slice(0, 3);

    advisories.push({
      destinationId,
      destinationName: dest.name,
      matchedPeriods: matched,
      cartPlaceIds: places.map((p) => p.id),
      alternatives,
    });
  }
  return advisories;
}
