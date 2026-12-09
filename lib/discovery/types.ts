/**
 * Discovery Engine — data-architecture types.
 *
 * These extend (never duplicate) the existing exported interfaces in
 * lib/discovery-data.ts — DiscoveryDestination, NearbyPlace,
 * RouteHighwayStop, ScoredDestination. Nothing here replaces those names or
 * changes a single existing field, so every current Discovery UI component
 * keeps compiling and rendering unchanged; this module only adds the richer
 * fields and separate "suggestion"/"recommendation" models the data
 * architecture needs, without pretending every mock entry already carries
 * real-world-verified facts.
 */

/** How much a reader should trust a given fact.
 *  - "verified": cross-checked against a named, citable source in this
 *    codebase's audit (e.g. Wikipedia's coordinate infobox) and found to
 *    agree within a reasonable tolerance.
 *  - "needs-review": checked, but the source disagreed, was ambiguous, or
 *    the check surfaced something a human should confirm before trusting it.
 *  - "indicative": not a fact at all — a plausible, hand-picked
 *    demonstration value (a cost, a duration, a detour) that was never
 *    meant to be verified, only to look realistic for this preview build.
 *  - "unverified": a stated fact (coordinates, description, image) that has
 *    not been checked against any outside source yet. Default for anything
 *    not explicitly audited. */
export type DataStatus = "verified" | "needs-review" | "indicative" | "unverified";

/** Phase-2 "Destination" model. In code this is `DiscoveryDestination`
 *  (lib/discovery-data.ts) — listed here only to document the mapping the
 *  product spec asked for; it is not a separate type to keep in sync.
 *  Fields added on top of the original interface: `slug`, `state`,
 *  `popularityRank`, `verificationStatus`. */
export interface DestinationDataFields {
  slug: string;
  state: string;
  /** Lower is more popular/well-known; used for the "Popular" landing rail
   *  instead of the previous `!id.startsWith("disc-")` naming convention. */
  popularityRank: number;
  verificationStatus: DataStatus;
}

/** Phase-2 "Attraction / Place" model. In code this is `NearbyPlace`.
 *  Fields added: `openingInfo`, `entryFeeINR`, `accessibilityInfo`,
 *  `verificationStatus`. All optional — "where available" per the spec;
 *  absence means genuinely not known, not zero/free. */
export interface AttractionDataFields {
  openingInfo?: string;
  entryFeeINR?: number;
  accessibilityInfo?: string;
  verificationStatus: DataStatus;
}

/** Phase-2 "Route suggestion" model — this is new; `RouteHighwayStop`
 *  (lib/discovery-data.ts) gains these fields directly rather than being
 *  wrapped in a parallel type, since every existing field it already has
 *  (origin/destination via `betweenIds`, coordinates, detour figures) is
 *  exactly what this model asks for. */
export type DetourCalculationMethod =
  | "osrm-route-comparison" // real OSRM routing: base route vs route via the stop
  | "cross-track-geometry" // haversine point-to-line-segment estimate (no road network)
  | "manual-estimate"; // hand-authored, not derived from any calculation

export interface RouteSuggestionDataFields {
  calculationMethod: DetourCalculationMethod;
  /** "calculated" = produced by an actual geometry/routing computation this
   *  session; "indicative" = a plausible but hand-picked number; the UI's
   *  IndicativeTag should show whenever this is not "calculated". */
  confidence: "calculated" | "indicative" | "unavailable";
}

/** Phase-2 "Recommendation metadata" model. Replaces the previous bare
 *  `{ score, matchReasons }` shape of `ScoredDestination` with named,
 *  independently inspectable fields — so a reason string is always backed
 *  by a concrete factor, never an opaque number. */
export interface RecommendationMeta {
  /** 0-1 contribution from matched interest categories. */
  interestMatch: number;
  /** 0-1 contribution from how close `recommendedDays` is to the traveler's
   *  requested trip length. */
  durationFit: number;
  /** 0-1 contribution from whether the traveler's daily budget falls inside
   *  the destination's indicative budget band. */
  budgetFit: number;
  /** 0-1 contribution from travel-style and companion-type alignment. */
  styleFit: number;
  /** 0-1 contribution from straight-line proximity to the traveler's
   *  starting point, when coordinates for it are available. */
  distanceRelevance: number;
  /** Weighted sum of the above — a transparent ranking score, not an
   *  opaque ML/AI output. Every point is traceable to one of the fields
   *  above via `reasons`. */
  rankingScore: number;
  reasons: string[];
}
