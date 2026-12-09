"use client";

import { KeyboardEvent, useEffect, useRef, useState } from "react";
import { History, Loader2, MapPin, Navigation, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { GeocodedPlace, POPULAR_PLACES, addRecentLocation, getRecentLocations, searchPlaces } from "@/lib/geocoding";

const DEBOUNCE_MS = 400;

/**
 * Map Planner Lab prototype — a leaner, standalone place-search box
 * (search + popular chips + recents), reusing the same
 * lib/geocoding.ts (Nominatim) calls and throttling the existing
 * Organizer location picker already relies on. Deliberately NOT the
 * same component as components/trips/location/location-picker-panel.tsx
 * — that one owns its own "confirm to proceed" footer semantics, which
 * don't fit this lab's "pick to add" / "pick to replace the start"
 * flows — but it never duplicates the underlying search/geocoding logic.
 */
export function PlaceSearchBox({
  placeholder,
  onSelect,
  onUseCurrentLocation,
  locating,
  locationMessage,
}: {
  placeholder: string;
  onSelect: (place: GeocodedPlace) => void;
  onUseCurrentLocation?: () => void;
  locating?: boolean;
  locationMessage?: string | null;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodedPlace[] | null>(null);
  const [searchState, setSearchState] = useState<"idle" | "loading" | "error" | "empty" | "done">("idle");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recents, setRecents] = useState<GeocodedPlace[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setRecents(getRecentLocations());
  }, []);

  function runSearch(q: string) {
    abortRef.current?.abort();
    if (!q.trim()) {
      setResults(null);
      setSearchState("idle");
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setSearchState("loading");
    searchPlaces(q, controller.signal)
      .then((places) => {
        setResults(places);
        setSearchState(places.length === 0 ? "empty" : "done");
        setActiveIndex(-1);
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setSearchState("error");
      });
  }

  function handleQueryChange(next: string) {
    setQuery(next);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runSearch(next), DEBOUNCE_MS);
  }

  function pick(place: GeocodedPlace) {
    onSelect(place);
    addRecentLocation(place);
    setRecents(getRecentLocations());
    setQuery("");
    setResults(null);
    setSearchState("idle");
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!results || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      pick(results[activeIndex]);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-grey" />
        <input
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full rounded-xl border border-navy/15 bg-white py-2.5 pl-9 pr-3 font-body text-sm text-navy placeholder:text-text-grey/60 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/10"
        />
        {searchState === "loading" && <Loader2 size={15} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-text-grey" />}
      </div>

      {onUseCurrentLocation && (
        <>
          <button
            type="button"
            onClick={onUseCurrentLocation}
            disabled={locating}
            className="flex w-fit items-center gap-1.5 font-body text-xs font-semibold text-navy underline-offset-2 hover:text-orange hover:underline disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Navigation size={12} />
            {locating ? "Locating..." : "Use My Current Location"}
          </button>
          {locationMessage && <p className="font-body text-xs text-text-grey">{locationMessage}</p>}
        </>
      )}

      {query.trim() && (
        <div className="max-h-64 overflow-y-auto rounded-xl border border-navy/10">
          {searchState === "error" && (
            <p className="px-3 py-3 font-body text-sm text-text-grey">
              Something went wrong searching.{" "}
              <button type="button" onClick={() => runSearch(query)} className="font-semibold text-orange underline underline-offset-2">
                Try again
              </button>
            </p>
          )}
          {searchState === "empty" && <p className="px-3 py-3 font-body text-sm text-text-grey">No place found. Try a different search.</p>}
          {searchState === "done" &&
            results?.map((place, i) => (
              <button
                key={place.id}
                type="button"
                onClick={() => pick(place)}
                className={cn(
                  "flex w-full items-center gap-2.5 border-b border-navy/10 px-3 py-2.5 text-left last:border-b-0 hover:bg-navy/[0.03]",
                  i === activeIndex && "bg-mint/10"
                )}
              >
                <MapPin size={14} className="shrink-0 text-navy/40" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-body text-sm font-medium text-navy">{place.name}</span>
                  <span className="block truncate font-body text-xs text-text-grey">{place.district}</span>
                </span>
              </button>
            ))}
        </div>
      )}

      {!query.trim() && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5">
            {POPULAR_PLACES.map((place) => (
              <button
                key={place.id}
                type="button"
                onClick={() => pick(place)}
                className="rounded-full border border-navy/15 px-3 py-1 font-body text-xs text-navy transition-colors hover:border-orange hover:text-orange"
              >
                {place.name}
              </button>
            ))}
          </div>
          {recents.length > 0 && (
            <div>
              <p className="flex items-center gap-1.5 font-body text-[11px] font-semibold uppercase tracking-wide text-text-grey">
                <History size={11} /> Recent
              </p>
              <div className="mt-1 flex flex-col">
                {recents.map((place) => (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => pick(place)}
                    className="flex items-center gap-2.5 py-1.5 text-left hover:text-orange"
                  >
                    <MapPin size={12} className="shrink-0 text-navy/40" />
                    <span className="truncate font-body text-xs text-navy">{place.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
