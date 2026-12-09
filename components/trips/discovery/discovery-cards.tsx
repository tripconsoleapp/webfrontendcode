"use client";

import Image from "next/image";
import { Check, Clock, Loader2, MapPin, MapPinned, Plus, Route as RouteIcon, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import { DiscoveryDestination, NearbyPlace, RouteHighwayStop } from "@/lib/discovery-data";
import type { LiveDetourState } from "./use-live-route-detours";

function CategoryBadge({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-white/90 px-2.5 py-1 font-body text-[11px] font-semibold uppercase tracking-wide text-navy shadow-sm">
      {label}
    </span>
  );
}

/** Flags a value as sample/demonstration data rather than a live or verified
 *  figure — used next to indicative costs, durations, and detours so the
 *  distinction is visible at the point of information, not just a footnote. */
export function IndicativeTag() {
  return (
    <span className="rounded-full bg-navy/[0.06] px-1.5 py-0.5 font-body text-[10px] font-medium uppercase tracking-wide text-navy/50">
      Indicative
    </span>
  );
}

/** Flags a figure as a real road-routing result (OSRM), as opposed to the
 *  straight-line/geometric estimate `IndicativeTag` marks — the two must
 *  never be visually interchangeable, since one is a verified calculation
 *  and the other is a plausible guess. */
export function LiveRouteTag() {
  return (
    <span className="rounded-full bg-mint/50 px-1.5 py-0.5 font-body text-[10px] font-medium uppercase tracking-wide text-navy/70">
      Live route
    </span>
  );
}

/** Flags a card as dynamically discovered along the current route (not a
 *  pre-curated catalog suggestion) — shown only on cards the caller marks
 *  `suggested`, so existing curated-card call sites render unchanged. */
export function SuggestedTag() {
  return (
    <span className="flex items-center gap-1 rounded-full border border-orange/30 bg-orange/10 px-2 py-0.5 font-body text-[10px] font-semibold uppercase tracking-wide text-orange">
      <RouteIcon size={10} /> Along your route
    </span>
  );
}

export function AddButton({
  added,
  pending,
  onAdd,
}: {
  added: boolean;
  pending?: boolean;
  onAdd: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onAdd}
      disabled={added || pending}
      aria-busy={pending}
      className={cn(
        "flex items-center justify-center gap-1.5 rounded-full px-4 py-2 font-body text-xs font-semibold transition-colors",
        added
          ? "cursor-default bg-mint/60 text-navy"
          : pending
            ? "cursor-wait bg-orange/60 text-white"
            : "bg-orange text-white hover:bg-orange/90"
      )}
    >
      {added ? (
        <>
          <Check size={13} /> Added to Trip
        </>
      ) : pending ? (
        <>
          <Loader2 size={13} className="animate-spin" /> Adding...
        </>
      ) : (
        <>
          <Plus size={13} /> Add to Trip
        </>
      )}
    </button>
  );
}

export function ViewOnMapButton({ onClick, active }: { onClick: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="View on map"
      title="View on map"
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors",
        active ? "border-orange bg-orange/10 text-orange" : "border-navy/15 text-navy/60 hover:border-orange/50 hover:text-orange"
      )}
    >
      <MapPinned size={14} />
    </button>
  );
}

export function DestinationDiscoveryCard({
  destination,
  matchReasons,
  added,
  pending,
  onExplore,
  onAdd,
}: {
  destination: DiscoveryDestination;
  matchReasons: string[];
  added: boolean;
  pending?: boolean;
  onExplore: () => void;
  onAdd: () => void;
}) {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative h-44 w-full shrink-0">
        <Image
          src={destination.image}
          alt={destination.name}
          fill
          sizes="(min-width: 1024px) 360px, 100vw"
          className="object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {destination.categories.slice(0, 2).map((c) => (
            <CategoryBadge key={c} label={c} />
          ))}
        </div>
        <div className="absolute bottom-3 left-3 right-3">
          <h3 className="font-heading text-lg font-bold text-white">{destination.name}</h3>
          <p className="flex items-center gap-1 font-body text-xs text-white/80">
            <MapPin size={11} /> {destination.district}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <p className="font-body text-sm text-text-grey">{destination.description}</p>

        <div className="flex flex-wrap gap-x-3 gap-y-1 font-body text-xs text-navy/70">
          <span className="flex items-center gap-1">
            <Clock size={11} /> {destination.recommendedDays} day{destination.recommendedDays === 1 ? "" : "s"}
          </span>
          <span className="flex items-center gap-1">
            &#8377;{destination.budgetPerDayINR[0].toLocaleString("en-IN")}&ndash;
            {destination.budgetPerDayINR[1].toLocaleString("en-IN")}/day
            <IndicativeTag />
          </span>
          <span>Best: {destination.bestTimeToVisit}</span>
        </div>

        {matchReasons.length > 0 && (
          <div className="flex items-start gap-1.5 rounded-lg bg-mint/20 px-3 py-2">
            <Sparkles size={13} className="mt-0.5 shrink-0 text-navy/60" />
            <p className="font-body text-xs text-navy/80">{matchReasons[0]}</p>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onExplore}
            className="font-body text-xs font-semibold text-orange underline underline-offset-2"
          >
            Explore Destination
          </button>
          <AddButton added={added} pending={pending} onAdd={onAdd} />
        </div>
      </div>
    </div>
  );
}

export function NearbyPlaceCard({
  place,
  parentName,
  added,
  pending,
  onExplore,
  onAdd,
  onViewMap,
  viewMapActive,
  suggested,
  distanceFromRouteKm,
  liveDetour,
}: {
  place: NearbyPlace;
  parentName?: string;
  added: boolean;
  pending?: boolean;
  onExplore: () => void;
  onAdd: () => void;
  onViewMap?: () => void;
  viewMapActive?: boolean;
  /** Marks this card as a dynamically-discovered, non-catalog suggestion
   *  rather than a curated one — shows the `SuggestedTag` and, when
   *  `distanceFromRouteKm` is given, that instead of the usual
   *  catalog-relative "X km from <parentName>" line (which would otherwise
   *  describe distance to a catalog destination this card isn't about). */
  suggested?: boolean;
  distanceFromRouteKm?: number;
  /** Live, OSRM-backed detour calculation for this discovered attraction —
   *  reuses the same state shape and visual treatment as RouteStopCard's
   *  curated-stop detour display. Absent for curated-card call sites. */
  liveDetour?: LiveDetourState;
}) {
  const calculated =
    liveDetour?.status === "calculated" && liveDetour.result.additionalDistanceKm !== null ? liveDetour.result : null;

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-sm transition-shadow hover:shadow-md sm:flex-row">
      <div className="relative h-40 w-full shrink-0 sm:h-auto sm:w-44">
        <Image src={place.image} alt={place.name} fill sizes="176px" className="object-cover" />
        <div className="absolute left-2 top-2">
          <CategoryBadge label={place.category} />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="font-heading text-base font-bold text-navy">{place.name}</h3>
            {suggested && <SuggestedTag />}
          </div>
          {suggested ? (
            distanceFromRouteKm !== undefined && (
              <p className="font-body text-xs text-text-grey">{distanceFromRouteKm} km from your route</p>
            )
          ) : (
            parentName && (
              <p className="font-body text-xs text-text-grey">
                {place.distanceFromDestinationKm} km from {parentName}
              </p>
            )
          )}
        </div>
        <p className="line-clamp-2 font-body text-sm text-text-grey">{place.description}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-xs text-navy/70">
          <span className="flex items-center gap-1">
            <Clock size={11} /> {place.recommendedDuration}
          </span>
          <span className="flex items-center gap-1">
            {place.indicativeCost}
            <IndicativeTag />
          </span>
          {calculated ? (
            <span className="flex items-center gap-1">
              +{calculated.additionalDistanceKm} km / +{calculated.additionalTimeMin} min detour via road route
              <LiveRouteTag />
            </span>
          ) : liveDetour?.status === "indicative" && liveDetour.result.additionalDistanceKm !== null ? (
            <span className="flex items-center gap-1">
              ~{liveDetour.result.additionalDistanceKm} km / ~{liveDetour.result.additionalTimeMin} min detour
              <IndicativeTag />
            </span>
          ) : null}
          {liveDetour?.status === "loading" && (
            <span className="flex items-center gap-1 text-navy/45">
              <Loader2 size={11} className="animate-spin" /> Calculating detour...
            </span>
          )}
          {liveDetour?.status === "unavailable" && (
            <span className="text-navy/45">Road-route calculation unavailable.</span>
          )}
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onExplore}
            className="font-body text-xs font-semibold text-orange underline underline-offset-2"
          >
            Explore Details
          </button>
          <div className="flex items-center gap-2">
            {onViewMap && <ViewOnMapButton onClick={onViewMap} active={viewMapActive} />}
            <AddButton added={added} pending={pending} onAdd={onAdd} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function MiniDestinationCard({
  destination,
  onClick,
}: {
  destination: DiscoveryDestination;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-60 shrink-0 flex-col overflow-hidden rounded-xl border border-navy/10 bg-white text-left shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="relative h-32 w-full">
        <Image
          src={destination.image}
          alt={destination.name}
          fill
          sizes="240px"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-col gap-1 p-3">
        <h4 className="font-heading text-sm font-bold text-navy">{destination.name}</h4>
        <p className="line-clamp-2 font-body text-xs text-text-grey">{destination.description}</p>
      </div>
    </button>
  );
}

export function MiniPlaceCard({ place, onClick }: { place: NearbyPlace; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-60 shrink-0 flex-col overflow-hidden rounded-xl border border-navy/10 bg-white text-left shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="relative h-32 w-full">
        <Image
          src={place.image}
          alt={place.name}
          fill
          sizes="240px"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-col gap-1 p-3">
        <h4 className="font-heading text-sm font-bold text-navy">{place.name}</h4>
        <p className="line-clamp-2 font-body text-xs text-text-grey">{place.description}</p>
      </div>
    </button>
  );
}

export function RouteStopCard({
  stop,
  added,
  pending,
  liveDetour,
  onExplore,
  onAdd,
  onViewMap,
  viewMapActive,
}: {
  stop: RouteHighwayStop;
  added: boolean;
  pending?: boolean;
  /** Live, OSRM-backed detour calculation for this exact stop/leg — absent
   *  while the caller hasn't started tracking it yet, in which case the
   *  card falls back to `stop`'s own synchronous indicative figure. */
  liveDetour?: LiveDetourState;
  onExplore: () => void;
  onAdd: () => void;
  onViewMap?: () => void;
  viewMapActive?: boolean;
}) {
  const calculated =
    liveDetour?.status === "calculated" && liveDetour.result.additionalDistanceKm !== null ? liveDetour.result : null;

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-sm transition-shadow hover:shadow-md sm:flex-row">
      <div className="relative h-40 w-full shrink-0 sm:h-auto sm:w-44">
        <Image src={stop.image} alt={stop.name} fill sizes="176px" className="object-cover" />
        <div className="absolute left-2 top-2">
          <CategoryBadge label={stop.category} />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-heading text-base font-bold text-navy">{stop.name}</h3>
        <p className="line-clamp-2 font-body text-sm text-text-grey">{stop.description}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-xs text-navy/70">
          <span className="flex items-center gap-1">
            <Clock size={11} /> {stop.recommendedDuration}
          </span>
          {calculated ? (
            <span className="flex items-center gap-1">
              +{calculated.additionalDistanceKm} km / +{calculated.additionalTimeMin} min via road route
              <LiveRouteTag />
            </span>
          ) : (
            <span className="flex items-center gap-1">
              ~{stop.detourKm} km / ~{stop.detourMinutes} min detour
              <IndicativeTag />
            </span>
          )}
          {liveDetour?.status === "loading" && (
            <span className="flex items-center gap-1 text-navy/45">
              <Loader2 size={11} className="animate-spin" /> Calculating detour...
            </span>
          )}
          {liveDetour?.status === "unavailable" && (
            <span className="text-navy/45">Road-route calculation unavailable.</span>
          )}
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onExplore}
            className="font-body text-xs font-semibold text-orange underline underline-offset-2"
          >
            Explore Details
          </button>
          <div className="flex items-center gap-2">
            {onViewMap && <ViewOnMapButton onClick={onViewMap} active={viewMapActive} />}
            <AddButton added={added} pending={pending} onAdd={onAdd} />
          </div>
        </div>
      </div>
    </div>
  );
}
