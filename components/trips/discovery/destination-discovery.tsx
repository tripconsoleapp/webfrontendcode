"use client";

import { useMemo } from "react";
import { cn } from "@/lib/cn";
import {
  CompanionType,
  COMPANION_TYPES,
  DestinationDiscoveryFilters,
  DiscoveryCategory,
  DISCOVERY_CATEGORIES,
  DiscoveryDestination,
  recommendDestinations,
  TravelStyle,
  TRAVEL_STYLES,
} from "@/lib/discovery-data";
import { DestinationDiscoveryCard } from "./discovery-cards";

function Chip({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-3.5 py-1.5 font-body text-xs font-semibold capitalize transition-colors",
        active ? "border-orange bg-orange text-white" : "border-navy/15 bg-white text-navy hover:border-orange/50"
      )}
    >
      {label}
    </button>
  );
}

export function DestinationDiscovery({
  defaultStartLocationName,
  filters,
  onFiltersChange,
  addedIds,
  pendingIds,
  onExplore,
  onAdd,
}: {
  defaultStartLocationName?: string;
  /** Owned by the parent (DiscoveryEngine) so filters survive switching to
   *  another mode and back — this component never unmounts/remounts the
   *  state that drives it. */
  filters: DestinationDiscoveryFilters;
  onFiltersChange: (next: DestinationDiscoveryFilters) => void;
  addedIds: Set<string>;
  pendingIds: Set<string>;
  onExplore: (destination: DiscoveryDestination) => void;
  onAdd: (destination: DiscoveryDestination) => void;
}) {
  const { days, budgetPerDay: budget, companions, interests, travelStyle } = filters;

  const results = useMemo(
    () => recommendDestinations(filters),
    [filters]
  );

  function setDays(value: number | undefined) {
    onFiltersChange({ ...filters, days: value });
  }
  function setBudget(value: number | undefined) {
    onFiltersChange({ ...filters, budgetPerDay: value });
  }
  function setCompanions(value: CompanionType | undefined) {
    onFiltersChange({ ...filters, companions: value });
  }
  function setTravelStyle(value: TravelStyle | undefined) {
    onFiltersChange({ ...filters, travelStyle: value });
  }
  function toggleInterest(cat: DiscoveryCategory) {
    onFiltersChange({
      ...filters,
      interests: interests.includes(cat) ? interests.filter((c) => c !== cat) : [...interests, cat],
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl border border-navy/10 bg-white p-5">
        <h2 className="font-heading text-lg font-bold text-navy">Tell us what you&apos;re after</h2>
        <p className="mt-1 font-body text-sm text-text-grey">
          {defaultStartLocationName
            ? `Starting from ${defaultStartLocationName}. `
            : ""}
          Adjust any filter — recommendations update immediately.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-body text-xs font-semibold text-text-grey">Number of days</span>
            <input
              type="number"
              min={1}
              max={14}
              value={days ?? ""}
              onChange={(e) => setDays(e.target.value ? Number(e.target.value) : undefined)}
              placeholder="Any"
              className="rounded-xl border border-navy/15 px-3 py-2 font-body text-sm text-navy outline-none focus:border-orange"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-body text-xs font-semibold text-text-grey">Budget per day (&#8377;)</span>
            <input
              type="number"
              min={500}
              step={500}
              value={budget ?? ""}
              onChange={(e) => setBudget(e.target.value ? Number(e.target.value) : undefined)}
              placeholder="Any"
              className="rounded-xl border border-navy/15 px-3 py-2 font-body text-sm text-navy outline-none focus:border-orange"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-body text-xs font-semibold text-text-grey">Travel companions</span>
            <select
              value={companions ?? ""}
              onChange={(e) => setCompanions((e.target.value || undefined) as CompanionType | undefined)}
              className="rounded-xl border border-navy/15 px-3 py-2 font-body text-sm text-navy outline-none focus:border-orange"
            >
              <option value="">Any</option>
              {COMPANION_TYPES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-body text-xs font-semibold text-text-grey">Travel style</span>
            <select
              value={travelStyle ?? ""}
              onChange={(e) => setTravelStyle((e.target.value || undefined) as TravelStyle | undefined)}
              className="rounded-xl border border-navy/15 px-3 py-2 font-body text-sm text-navy outline-none focus:border-orange"
            >
              <option value="">Any</option>
              {TRAVEL_STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4">
          <span className="font-body text-xs font-semibold text-text-grey">Interests</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {DISCOVERY_CATEGORIES.map((cat) => (
              <Chip key={cat.id} active={interests.includes(cat.id)} label={cat.label} onClick={() => toggleInterest(cat.id)} />
            ))}
          </div>
        </div>
      </div>

      <div>
        <p className="mb-3 font-body text-sm text-text-grey">
          {results.length} destination{results.length === 1 ? "" : "s"} recommended
        </p>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {results.map(({ destination, matchReasons }) => (
            <DestinationDiscoveryCard
              key={destination.id}
              destination={destination}
              matchReasons={matchReasons}
              added={addedIds.has(destination.id)}
              pending={pendingIds.has(destination.id)}
              onExplore={() => onExplore(destination)}
              onAdd={() => onAdd(destination)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
