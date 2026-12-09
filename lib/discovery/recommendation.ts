/**
 * Discovery Engine — recommendation scoring.
 *
 * Kept independent of both the UI and the mock dataset module: this file
 * only knows about plain destination-shaped objects and filter objects, so
 * it can be unit-tested on its own and swapped for a backend recommendation
 * service later without the UI changing. This is a transparent, rule-based
 * ranking — every point in `rankingScore` traces back to one of the five
 * named fields in `RecommendationMeta`, never an opaque or "AI" score.
 */
import type { RecommendationMeta } from "./types";
import { haversineDistanceKm, isValidCoordinate, type GeoPoint } from "./geo";

export interface RecommendationCandidate {
  id: string;
  categories: string[];
  recommendedDays: number;
  budgetPerDayINR: [number, number];
  travelStyles: string[];
  companionFit: string[];
  lat: number;
  lng: number;
}

export interface RecommendationFilters {
  interests: string[];
  categoryLabel: (category: string) => string;
  days?: number;
  budgetPerDay?: number;
  companions?: string;
  travelStyle?: string;
  /** Traveler's starting-point coordinates, when known — enables the
   *  "close to your starting location" factor with a real computed
   *  distance instead of a placeholder. */
  startLocation?: GeoPoint;
}

// Weights are explicit constants (not magic numbers inline) so the relative
// importance of each factor is visible and easy to adjust in one place.
const WEIGHTS = {
  interestMatch: 3,
  durationFit: 2,
  budgetFit: 2,
  styleFit: 2,
  distanceRelevance: 1.5,
} as const;

/** Beyond this straight-line distance, "closeness to start" stops being a
 *  meaningful signal for a Kerala-scale trip (the state is ~550km end to
 *  end), so distanceRelevance floors at 0 rather than going negative. */
const DISTANCE_RELEVANCE_RANGE_KM = 400;

export function scoreDestination(
  destination: RecommendationCandidate,
  filters: RecommendationFilters
): RecommendationMeta {
  const reasons: { text: string; weight: number }[] = [];

  // --- interest match -----------------------------------------------
  let interestMatch = 0;
  if (filters.interests.length > 0) {
    const matched = destination.categories.filter((c) => filters.interests.includes(c));
    interestMatch = matched.length / filters.interests.length;
    if (matched.length > 0) {
      reasons.push({
        text: `Matches your interest in ${matched.map((c) => filters.categoryLabel(c)).join(", ")}`,
        weight: interestMatch * WEIGHTS.interestMatch,
      });
    }
  }

  // --- duration fit ---------------------------------------------------
  let durationFit = 0;
  if (filters.days) {
    const dayDiff = Math.abs(destination.recommendedDays - filters.days);
    durationFit = Math.max(0, 1 - dayDiff / Math.max(filters.days, destination.recommendedDays));
    if (dayDiff === 0) {
      reasons.push({ text: `Ideal for a ${filters.days}-day trip`, weight: durationFit * WEIGHTS.durationFit });
    } else if (dayDiff === 1) {
      reasons.push({
        text: `Close to your ${filters.days}-day trip length`,
        weight: durationFit * WEIGHTS.durationFit,
      });
    }
  }

  // --- budget fit ------------------------------------------------------
  let budgetFit = 0;
  if (filters.budgetPerDay) {
    const [min, max] = destination.budgetPerDayINR;
    if (filters.budgetPerDay >= min && filters.budgetPerDay <= max) {
      budgetFit = 1;
      reasons.push({ text: "Fits your selected daily budget", weight: WEIGHTS.budgetFit });
    } else if (filters.budgetPerDay > max) {
      // Still affordable, just more budget than strictly needed.
      budgetFit = 0.4;
    } else {
      // Below the destination's minimum — a genuine mismatch, not a bonus.
      budgetFit = 0;
    }
  }

  // --- style / companion fit ------------------------------------------
  let styleFit = 0;
  if (filters.travelStyle && destination.travelStyles.includes(filters.travelStyle)) {
    styleFit += 0.5;
    reasons.push({ text: `Fits a ${filters.travelStyle} travel style`, weight: 0.5 * WEIGHTS.styleFit });
  }
  if (filters.companions && destination.companionFit.includes(filters.companions)) {
    styleFit += 0.5;
    reasons.push({ text: `Popular with ${filters.companions} travelers`, weight: 0.5 * WEIGHTS.styleFit });
  }

  // --- distance relevance ----------------------------------------------
  let distanceRelevance = 0;
  if (filters.startLocation && isValidCoordinate(filters.startLocation) && isValidCoordinate(destination)) {
    const distanceKm = haversineDistanceKm(filters.startLocation, destination);
    distanceRelevance = Math.max(0, 1 - distanceKm / DISTANCE_RELEVANCE_RANGE_KM);
    if (distanceKm < 80) {
      reasons.push({
        text: "Close to your starting location",
        weight: distanceRelevance * WEIGHTS.distanceRelevance,
      });
    }
  }

  const rankingScore =
    interestMatch * WEIGHTS.interestMatch +
    durationFit * WEIGHTS.durationFit +
    budgetFit * WEIGHTS.budgetFit +
    styleFit * WEIGHTS.styleFit +
    distanceRelevance * WEIGHTS.distanceRelevance;

  const orderedReasons = reasons
    .sort((a, b) => b.weight - a.weight)
    .map((r) => r.text);

  return {
    interestMatch,
    durationFit,
    budgetFit,
    styleFit,
    distanceRelevance,
    rankingScore,
    reasons: orderedReasons.length > 0 ? orderedReasons : [`A well-rounded ${destination.categories[0] ?? "Kerala"} destination`],
  };
}
