"use client";

import { useEffect, useMemo, useState } from "react";
import { MapPin, Search, Send } from "lucide-react";
import { cn } from "@/lib/cn";
import { DESTINATIONS, searchDestinations } from "@/lib/plan/data";
import { ALL_THEMES, THEME_LABELS, type Theme } from "@/lib/plan/types";

const POPULAR_DESTINATION_IDS = ["munnar", "kochi", "alappuzha", "wayanad"];

const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 focus-visible:ring-offset-2";

/**
 * Reusable "ways to start" controls — theme chips, a destination search
 * box, and a chat composer. One source of truth for the expandable panel
 * on /trips/new (see components/trips/start-your-journey.tsx): each
 * renders only its own interactive piece — the caller decides layout,
 * trip-type handling, and where to navigate.
 */

export function ThemeControl({ onSelect }: { onSelect: (theme: Theme) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {ALL_THEMES.map((theme) => (
        <button
          key={theme}
          type="button"
          onClick={() => onSelect(theme)}
          className={cn(
            "rounded-full border border-navy/20 px-3.5 py-1.5 text-sm font-medium text-navy transition-colors hover:border-navy hover:bg-navy/5",
            FOCUS_RING
          )}
        >
          {THEME_LABELS[theme]}
        </button>
      ))}
    </div>
  );
}

export function DestinationControl({ onSelect }: { onSelect: (destinationId: string) => void }) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => (query.trim() ? searchDestinations(query).slice(0, 5) : []), [query]);
  const popular = useMemo(
    () =>
      POPULAR_DESTINATION_IDS.map((id) => DESTINATIONS.find((d) => d.id === id)).filter(
        (d): d is NonNullable<typeof d> => Boolean(d)
      ),
    []
  );

  return (
    <div>
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-grey" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Where to? Munnar, Wayanad, Kovalam"
          className="w-full rounded-xl border border-navy/15 py-2.5 pl-9 pr-3 text-sm text-navy outline-none focus:border-navy"
        />
      </div>

      {results.length > 0 ? (
        <div className="mt-2 overflow-hidden rounded-xl border border-navy/10">
          {results.map((dest) => (
            <button
              key={dest.id}
              type="button"
              onClick={() => onSelect(dest.id)}
              className={cn(
                "flex w-full items-center gap-2 border-b border-navy/10 px-3 py-2.5 text-left text-sm text-navy last:border-b-0 hover:bg-navy/5",
                FOCUS_RING
              )}
            >
              <MapPin size={14} className="shrink-0 text-text-grey" />
              {dest.name}
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          {popular.map((dest) => (
            <button
              key={dest.id}
              type="button"
              onClick={() => onSelect(dest.id)}
              className={cn(
                "rounded-full border border-navy/20 px-3.5 py-1.5 text-sm font-medium text-navy transition-colors hover:border-navy hover:bg-navy/5",
                FOCUS_RING
              )}
            >
              {dest.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ChatControl({ onSubmit }: { onSubmit: (message: string) => void }) {
  const [message, setMessage] = useState("");
  const [available, setAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/plan/chat")
      .then((res) => (res.ok ? res.json() : { available: false }))
      .then((data) => {
        if (!cancelled) setAvailable(Boolean(data.available));
      })
      .catch(() => {
        if (!cancelled) setAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const disabled = available !== true;

  function send() {
    if (disabled) return;
    onSubmit(message.trim());
  }

  return (
    <div>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
        disabled={disabled}
        placeholder="3 days, 40 students, Munnar, ₹1,500 per head"
        rows={2}
        className="w-full resize-none rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3 text-sm text-navy outline-none placeholder:text-text-grey/70 focus:border-navy focus:bg-white focus:ring-2 focus:ring-navy/10 disabled:cursor-not-allowed disabled:opacity-60"
      />
      <button
        type="button"
        onClick={send}
        disabled={disabled}
        className={cn(
          "mt-3 flex items-center justify-center gap-1.5 rounded-full bg-navy px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy/90 disabled:cursor-not-allowed disabled:opacity-50",
          FOCUS_RING
        )}
      >
        <Send size={14} />
        Ask the chat planner
      </button>
      {available === false && (
        <p className="mt-2 text-xs text-text-grey">
          Chat planner is not available right now — use theme or destination instead.
        </p>
      )}
    </div>
  );
}
