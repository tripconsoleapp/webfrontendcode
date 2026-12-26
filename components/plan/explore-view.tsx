"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { haversineKm } from "@/lib/plan/route";
import {
  DESTINATIONS,
  destinationsNear,
  placesByThemes,
  placesForDestination,
  searchDestinations,
} from "@/lib/plan/data";
import { ALL_THEMES, THEME_LABELS, type Theme } from "@/lib/plan/types";
import { useTripDraft } from "@/lib/plan/trip-draft";
import { PlaceCard } from "@/components/plan/place-card";
import { RoughDaysChips } from "@/components/plan/rough-days-chips";

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function monthsLabel(months: number[]): string {
  return months.map((m) => MONTH_LABELS[m - 1]).join(", ");
}

interface ExploreViewProps {
  mode: "theme" | "destination" | null;
  /** Preselects a theme filter — set when arriving via /plan?mode=theme&theme=<id> (e.g. a dashboard chip). */
  initialTheme?: Theme | null;
  /** Opens a destination directly — set when arriving via /plan?mode=destination&dest=<id>. Falls back to the plain search/list view if the id doesn't match anything. */
  initialDestinationId?: string | null;
  /** Prefills the destination search box — set when arriving with ?q=. */
  initialQuery?: string;
}

export function ExploreView({
  mode,
  initialTheme = null,
  initialDestinationId = null,
  initialQuery = "",
}: ExploreViewProps) {
  const { draft, addPlace, removePlace, setRoughDays } = useTripDraft();
  const [selectedThemes, setSelectedThemes] = useState<Theme[]>(initialTheme ? [initialTheme] : []);
  const [destQuery, setDestQuery] = useState(initialQuery);
  const [selectedDestinationId, setSelectedDestinationId] = useState<string | null>(initialDestinationId);

  const showRoughDaysPrompt = draft.cart.length > 0 && draft.roughDays === null;

  function toggleTheme(theme: Theme) {
    setSelectedThemes((prev) =>
      prev.includes(theme) ? prev.filter((t) => t !== theme) : [...prev, theme]
    );
  }

  const themePlaces = useMemo(() => placesByThemes(selectedThemes), [selectedThemes]);
  const destinationResults = useMemo(() => searchDestinations(destQuery), [destQuery]);
  const selectedDestination = useMemo(
    () => DESTINATIONS.find((d) => d.id === selectedDestinationId) ?? null,
    [selectedDestinationId]
  );
  const destinationPlaces = useMemo(
    () => (selectedDestination ? placesForDestination(selectedDestination.id) : []),
    [selectedDestination]
  );
  const nearbyDestinations = useMemo(() => {
    if (!selectedDestination) return [];
    const firstPlace = destinationPlaces[0];
    if (!firstPlace) return [];
    return destinationsNear(firstPlace, selectedDestination.id, haversineKm).slice(0, 2);
  }, [selectedDestination, destinationPlaces]);

  if (!mode) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <p className="text-text-grey">
          Pick a starting point:{" "}
          <Link href="/plan/explore?mode=theme" className="font-medium text-navy underline underline-offset-2">
            browse by theme
          </Link>{" "}
          or{" "}
          <Link href="/plan/explore?mode=destination" className="font-medium text-navy underline underline-offset-2">
            browse by destination
          </Link>
          .
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/plan" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
        <ArrowLeft size={15} />
        Back
      </Link>

      {mode === "theme" ? (
        <div className="mt-6">
          <h1 className="text-2xl font-semibold text-navy">Choose a theme</h1>
          <p className="mt-1 text-text-grey">Pick as many as fit — we&apos;ll show places that match any of them.</p>

          <div className="mt-5 flex flex-wrap gap-2">
            {ALL_THEMES.map((theme) => {
              const selected = selectedThemes.includes(theme);
              return (
                <button
                  key={theme}
                  type="button"
                  onClick={() => toggleTheme(theme)}
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                    selected ? "border-navy bg-navy text-white" : "border-navy/20 text-navy hover:bg-navy/5"
                  )}
                >
                  {THEME_LABELS[theme]}
                </button>
              );
            })}
          </div>

          {showRoughDaysPrompt && (
            <div className="mt-6 border border-orange/30 bg-orange/5 px-5 py-4">
              <p className="text-sm font-medium text-navy">Roughly how many days?</p>
              <div className="mt-3">
                <RoughDaysChips value={draft.roughDays} onChange={setRoughDays} />
              </div>
            </div>
          )}

          <div className="mt-6">
            {themePlaces.length === 0 ? (
              <p className="py-8 text-sm text-text-grey">No places match that combination yet.</p>
            ) : (
              themePlaces.map((place) => (
                <PlaceCard
                  key={place.id}
                  place={place}
                  inCart={draft.cart.includes(place.id)}
                  onAdd={() => addPlace(place.id)}
                  onRemove={() => removePlace(place.id)}
                />
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6">
          <h1 className="text-2xl font-semibold text-navy">Choose a destination</h1>

          <div className="relative mt-5">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-grey" />
            <input
              value={destQuery}
              onChange={(e) => setDestQuery(e.target.value)}
              placeholder="Search a destination"
              className="w-full rounded-xl border border-navy/15 py-2.5 pl-9 pr-3 text-sm text-navy outline-none focus:border-navy"
            />
          </div>

          {!selectedDestination ? (
            <div className="mt-4 flex flex-col">
              {destinationResults.length === 0 ? (
                <p className="py-8 text-sm text-text-grey">No destination matches &ldquo;{destQuery}&rdquo;.</p>
              ) : (
                destinationResults.map((dest) => (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => setSelectedDestinationId(dest.id)}
                    className="flex items-baseline justify-between gap-3 border-b border-navy/10 py-3 text-left last:border-b-0 hover:bg-navy/5"
                  >
                    <span>
                      <span className="font-medium text-navy">{dest.name}</span>{" "}
                      <span
                        className="text-sm font-light text-text-grey"
                        style={{ fontFamily: '"Noto Sans Malayalam", var(--font-body)' }}
                      >
                        {dest.nameMl}
                      </span>
                    </span>
                    <Badge variant="navy-outline" className="normal-case tracking-normal">
                      {dest.region}
                    </Badge>
                  </button>
                ))
              )}
            </div>
          ) : (
            <div className="mt-6">
              <button
                type="button"
                onClick={() => setSelectedDestinationId(null)}
                className="text-sm text-text-grey underline-offset-2 hover:underline"
              >
                Choose a different destination
              </button>

              <div className="mt-3 flex flex-wrap items-baseline gap-x-2">
                <h2 className="text-xl font-semibold text-navy">{selectedDestination.name}</h2>
                <span
                  className="text-sm font-light text-text-grey"
                  style={{ fontFamily: '"Noto Sans Malayalam", var(--font-body)' }}
                >
                  {selectedDestination.nameMl}
                </span>
              </div>
              <p className="mt-1 text-sm text-text-grey tabular-nums">
                Typically {selectedDestination.typicalDays} {selectedDestination.typicalDays === 1 ? "day" : "days"} · Best:{" "}
                {monthsLabel(selectedDestination.bestMonths)}
              </p>
              {selectedDestination.rushMonths.length > 0 && (
                <p className="mt-1 text-sm text-orange">
                  Gets crowded in {monthsLabel(selectedDestination.rushMonths)}.
                </p>
              )}

              {showRoughDaysPrompt && (
                <div className="mt-5 border border-orange/30 bg-orange/5 px-5 py-4">
                  <p className="text-sm font-medium text-navy">Roughly how many days?</p>
                  <div className="mt-3">
                    <RoughDaysChips value={draft.roughDays} onChange={setRoughDays} />
                  </div>
                </div>
              )}

              <div className="mt-5">
                {destinationPlaces.map((place) => (
                  <PlaceCard
                    key={place.id}
                    place={place}
                    inCart={draft.cart.includes(place.id)}
                    onAdd={() => addPlace(place.id)}
                    onRemove={() => removePlace(place.id)}
                  />
                ))}
              </div>

              {nearbyDestinations.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-text-grey">
                    Nearby destinations
                  </h3>
                  {nearbyDestinations.map((dest) => (
                    <div key={dest.id} className="mt-3">
                      <button
                        type="button"
                        onClick={() => setSelectedDestinationId(dest.id)}
                        className="text-sm font-medium text-navy underline-offset-2 hover:underline"
                      >
                        {dest.name}
                      </button>
                      {placesForDestination(dest.id)
                        .slice(0, 2)
                        .map((place) => (
                          <PlaceCard
                            key={place.id}
                            place={place}
                            inCart={draft.cart.includes(place.id)}
                            onAdd={() => addPlace(place.id)}
                            onRemove={() => removePlace(place.id)}
                          />
                        ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
