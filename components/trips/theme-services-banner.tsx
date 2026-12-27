"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import type { TripTheme } from "@/lib/trip-themes";
import type { ThemeMatch } from "@/lib/theme-services";

/** Shown above hotel / restaurant results when the trip has a theme. */
export function ThemeServicesBanner({
  theme,
  matchCount,
  total,
  noun,
  picksFirst,
  onPicksFirst,
  onlyTheme,
  onOnlyTheme,
}: {
  theme: TripTheme;
  matchCount: number;
  total: number;
  noun: string;
  picksFirst: boolean;
  onPicksFirst: (v: boolean) => void;
  onlyTheme: boolean;
  onOnlyTheme: (v: boolean) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-orange/10 px-5 py-3.5">
      <p className="font-body text-sm text-navy">
        <span aria-hidden>{theme.emoji}</span> <span className="font-semibold">{theme.label}</span> trip:{" "}
        {matchCount > 0 ? `${matchCount} of ${total} ${noun} fit your theme` : `no ${noun} here match the theme, showing all`}
      </p>
      {matchCount > 0 && (
        <div className="flex flex-wrap gap-2">
          <Toggle on={picksFirst} onClick={() => onPicksFirst(!picksFirst)} label="Theme picks first" />
          <Toggle on={onlyTheme} onClick={() => onOnlyTheme(!onlyTheme)} label={`Only theme ${noun}`} />
        </div>
      )}
    </div>
  );
}

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-3 py-1 font-body text-xs font-semibold transition-colors",
        on ? "border-orange bg-orange text-white" : "border-navy/20 bg-white text-navy hover:border-navy/40"
      )}
    >
      {on && <Check size={12} />} {label}
    </button>
  );
}

/** "🌿 Fits theme · Ayurveda, Spa" on a result card. */
export function ThemeFitBadge({ theme, match }: { theme: TripTheme; match: ThemeMatch }) {
  if (match.score === 0) return null;
  return (
    <span className="inline-flex w-fit items-center gap-1 rounded-full bg-mint/50 px-2.5 py-0.5 font-body text-[11px] font-semibold text-navy">
      <span aria-hidden>{theme.emoji}</span> Fits theme · {match.reasons.slice(0, 2).join(", ")}
    </span>
  );
}
