"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ThemePlaceCard } from "@/components/trips/discovery/theme-place-card";
import { cn } from "@/lib/cn";
import { TRIP_THEMES, TripThemeId, getTripTheme, suggestPlacesForTheme } from "@/lib/trip-themes";

/**
 * Starting a trip from a theme: pick the theme, see its places right away,
 * choose the ones to visit. The trip's details come next, and the chosen
 * places are on the route when the organizer reaches the Destinations step.
 */
export function ThemeStart({ themeId }: { themeId?: TripThemeId }) {
  const theme = getTripTheme(themeId);
  const suggestions = themeId ? suggestPlacesForTheme(themeId) : [];
  const [picked, setPicked] = useState<string[]>([]);
  const nights = suggestions.filter((s) => picked.includes(s.destination.id)).reduce((sum, s) => sum + s.nights, 0);

  function toggle(id: string) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  }

  if (!theme) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <Link href="/trips/new" className="inline-flex items-center gap-1.5 font-body text-sm text-text-grey transition-colors hover:text-navy">
            <ArrowLeft size={14} /> Back
          </Link>
          <h1 className="mt-2 font-heading text-3xl font-bold text-navy">What kind of trip does your group want?</h1>
          <p className="mt-2 font-body text-base text-text-grey">Pick a theme to see the places that fit it.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {TRIP_THEMES.map((t) => (
            <Link
              key={t.id}
              href={`/trips/new/theme?theme=${t.id}`}
              className="group flex items-start gap-3 rounded-2xl border border-navy/10 bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-orange/50 hover:bg-orange/5 hover:shadow-md"
            >
              <span aria-hidden className="text-2xl leading-none">{t.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-heading text-base font-semibold text-navy">{t.label}</span>
                <span className="mt-0.5 block font-body text-xs text-text-grey">{t.tagline}</span>
                <span className="mt-1.5 block font-body text-xs font-semibold text-orange">{t.places.length} places</span>
              </span>
              <ArrowRight size={16} className="mt-1 shrink-0 text-navy transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-24">
      <div>
        <Link href="/trips/new/theme" className="inline-flex items-center gap-1.5 font-body text-sm text-text-grey transition-colors hover:text-navy">
          <ArrowLeft size={14} /> All themes
        </Link>
        <h1 className="mt-2 font-heading text-3xl font-bold text-navy">
          <span aria-hidden>{theme.emoji}</span> {theme.label}
        </h1>
        <p className="mt-2 max-w-2xl font-body text-base text-text-grey">{theme.tagline}. Choose the places you want to visit.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {suggestions.map((s, i) => {
          const id = s.destination.id;
          const on = picked.includes(id);
          return (
            <ThemePlaceCard key={id} suggestion={s} rank={i + 1} selected={on}>
              <button
                type="button"
                onClick={() => toggle(id)}
                aria-pressed={on}
                aria-label={`${on ? "Remove" : "Choose"} ${s.destination.name}`}
                className={cn(
                  "mt-auto inline-flex w-fit items-center gap-1.5 rounded-full px-4 py-2 font-body text-sm font-semibold transition-colors",
                  on ? "bg-orange text-white hover:bg-orange/90" : "bg-navy text-white hover:bg-navy/90"
                )}
              >
                {on ? <Check size={14} /> : <Plus size={14} />} {on ? "Chosen" : "Choose"}
              </button>
            </ThemePlaceCard>
          );
        })}
      </div>

      <p className="font-body text-xs text-text-grey">Photos show the kind of scenery to expect and may not be of the exact place.</p>

      <div className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-4 border-t border-navy/10 bg-white px-10 py-4 lg:left-60">
        <p className="font-body text-sm text-text-grey" aria-live="polite">
          {picked.length === 0
            ? "Choose at least one place"
            : `${picked.length} place${picked.length === 1 ? "" : "s"} · ${nights} night${nights === 1 ? "" : "s"} suggested`}
        </p>
        {picked.length > 0 ? (
          <Link
            href={`/trips/create/loading?reset=1&theme=${theme.id}&places=${picked.map(encodeURIComponent).join(",")}`}
            className={buttonVariants({ variant: "accent", size: "md" })}
          >
            Next: Trip details &rarr;
          </Link>
        ) : (
          <span aria-disabled="true" className={cn(buttonVariants({ variant: "accent", size: "md" }), "cursor-not-allowed opacity-40")}>
            Next: Trip details &rarr;
          </span>
        )}
      </div>
    </div>
  );
}
