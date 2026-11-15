"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { KSRTC_STATIONS, KsrtcStation, getStationById } from "@/lib/ksrtc-ticket-data";

function filterStations(query: string, excludeId?: string): KsrtcStation[] {
  const pool = KSRTC_STATIONS.filter((s) => s.id !== excludeId);
  const needle = query.trim().toLowerCase();
  if (!needle) return pool;
  return pool.filter((s) => s.name.toLowerCase().includes(needle));
}

/** Wraps the first case-insensitive match of `query` inside `text` in a
 *  highlighted span — purely cosmetic, falls back to plain text if there's
 *  no match (e.g. the full unfiltered list shown before typing anything). */
function HighlightedLabel({ text, query }: { text: string; query: string }) {
  const needle = query.trim().toLowerCase();
  if (!needle) return <>{text}</>;
  const index = text.toLowerCase().indexOf(needle);
  if (index === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <span className="font-semibold text-orange">{text.slice(index, index + needle.length)}</span>
      {text.slice(index + needle.length)}
    </>
  );
}

interface LocationAutocompleteFieldProps {
  label: string;
  /** Committed station id, or "" when nothing valid is selected yet (free
   *  text the user typed but never picked from the list doesn't count). */
  value: string;
  onChange: (id: string) => void;
  /** The other field's current id — hidden from this field's own
   *  suggestions so From and To can never be set to the same station. */
  excludeId?: string;
  className?: string;
}

/** A searchable From/To field: typing filters KSRTC_STATIONS (the same
 *  supported-location list the plain <select> used before), selecting a
 *  suggestion commits it. Nothing is "selected" — and so nothing is
 *  submittable — until a real suggestion is clicked or chosen via
 *  keyboard, even if the typed text happens to look like a station name. */
export function LocationAutocompleteField({ label, value, onChange, excludeId, className }: LocationAutocompleteFieldProps) {
  const shouldReduce = useReducedMotion();
  const selected = value ? getStationById(value) : null;
  const [query, setQuery] = useState(selected?.name ?? "");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  // Clicking a field that already has a value should browse the full
  // list, the same as opening a plain <select> would — only once the
  // user actually types does the list narrow to match what they typed.
  const [hasTyped, setHasTyped] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Keeps the displayed text in sync with the committed station whenever
  // it changes from outside this field (e.g. the swap button, or the
  // other field's selection excluding this one) rather than only on
  // this field's own selections.
  useEffect(() => {
    if (!open) setQuery(selected?.name ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery(selected?.name ?? "");
        setHasTyped(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, value]);

  const suggestions = filterStations(hasTyped ? query : "", excludeId);

  function commit(station: KsrtcStation) {
    onChange(station.id);
    setQuery(station.name);
    setOpen(false);
    setActiveIndex(-1);
    setHasTyped(false);
  }

  function handleInputChange(text: string) {
    setQuery(text);
    setOpen(true);
    setActiveIndex(-1);
    setHasTyped(true);
    // Decommits immediately — the field only counts as having a real
    // selection again once a suggestion is actually picked below.
    if (value) onChange("");
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      if (!open) return;
      // Both the parent modal's own Escape handler and this field's are
      // ultimately listening on `document` (that's how React's event
      // delegation and the modal's manual `addEventListener` both end up
      // wired) — stopPropagation() alone only blocks bubbling to
      // ancestors, not a sibling listener already sitting on that same
      // node. stopImmediatePropagation() is what actually keeps Escape
      // from also closing the whole modal when it should just close this
      // dropdown first.
      e.stopPropagation();
      e.nativeEvent.stopImmediatePropagation();
      setOpen(false);
      setQuery(selected?.name ?? "");
      setHasTyped(false);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1));
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const pick = suggestions[activeIndex] ?? (suggestions.length === 1 ? suggestions[0] : undefined);
      if (pick) commit(pick);
    }
  }

  return (
    <div ref={containerRef} className={cn("relative flex min-w-0 flex-col", className)}>
      <span className="font-body text-[10px] font-semibold uppercase tracking-wide text-text-grey">{label}</span>
      <div className="relative mt-1">
        <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy/40" />
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={(e) => {
            setOpen(true);
            setHasTyped(false);
            e.target.select();
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search a city or town"
          className="w-full rounded-xl border border-navy/10 bg-white py-2.5 pl-8 pr-3 font-body text-sm text-navy focus:border-navy/30 focus:outline-none"
        />
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={listRef}
            role="listbox"
            aria-label={`${label} suggestions`}
            initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            animate={shouldReduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-0 top-full z-20 mt-2 max-h-64 w-full min-w-[220px] overflow-y-auto rounded-[16px] border border-navy/10 bg-white p-1.5 shadow-xl"
          >
            {suggestions.length === 0 ? (
              <p className="px-3 py-3 font-body text-sm text-text-grey">No locations found.</p>
            ) : (
              suggestions.map((station, i) => (
                <button
                  key={station.id}
                  type="button"
                  role="option"
                  aria-selected={i === activeIndex}
                  onMouseEnter={() => setActiveIndex(i)}
                  onClick={() => commit(station)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left font-body text-sm transition-colors",
                    i === activeIndex ? "bg-mint/20 text-navy" : "text-navy hover:bg-navy/5"
                  )}
                >
                  <span>
                    <HighlightedLabel text={station.name} query={hasTyped ? query : ""} />
                  </span>
                  <span className="font-body text-xs text-text-grey">{station.region}</span>
                </button>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
