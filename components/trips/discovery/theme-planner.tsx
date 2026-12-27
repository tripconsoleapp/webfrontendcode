"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, ArrowLeft, Check, CheckCircle2, Loader2, Plus, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { inRouteOrder, suggestionToStop } from "@/lib/theme-route";
import { DestinationStop } from "@/components/trips/itinerary-stop-card";
import { ThemePlaceCard } from "@/components/trips/discovery/theme-place-card";
import { TRIP_THEMES, ThemeSuggestion, TripThemeId, getTripTheme, suggestPlacesForTheme } from "@/lib/trip-themes";
import { setSelectedTripTheme, useSelectedTripTheme } from "@/lib/trip-theme-store";

/**
 * Theme-based planning: pick what the trip is about, and the places that
 * fit that theme are shown automatically, best match first, each with a
 * reason and suggested nights. Places are added to the trip the same way
 * as from the Discovery Engine.
 */
export function ThemePlanner({
  tripDestinations,
  routeEnd,
  onAddPlace,
  onClose,
}: {
  tripDestinations: { id: string; name: string }[];
  /** Where the route currently ends, so "Add all" adds places in a sensible
   *  driving order (nearest next) instead of list order. */
  routeEnd: { lat: number; lng: number } | null;
  onAddPlace: (stop: DestinationStop) => Promise<boolean> | void;
  onClose: () => void;
}) {
  const selected = useSelectedTripTheme();
  const [themeId, setThemeId] = useState<TripThemeId | null>(selected?.id ?? null);
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [justAdded, setJustAdded] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const theme = getTripTheme(themeId);
  const suggestions = themeId ? suggestPlacesForTheme(themeId) : [];
  const tripNames = new Set(tripDestinations.map((d) => d.name.toLowerCase()));
  const tripIds = new Set(tripDestinations.map((d) => d.id));
  const isAdded = (s: ThemeSuggestion) =>
    justAdded.has(s.destination.id) || tripIds.has(s.destination.id) || tripNames.has(s.destination.name.toLowerCase());
  const notAdded = suggestions.filter((s) => !isAdded(s));

  function showToast(type: "success" | "error", message: string) {
    setToast({ type, message });
    setTimeout(() => setToast((t) => (t?.message === message ? null : t)), 3500);
  }

  function chooseTheme(id: TripThemeId) {
    setThemeId(id);
    setSelectedTripTheme(id);
  }

  async function add(s: ThemeSuggestion): Promise<boolean> {
    const id = s.destination.id;
    if (isAdded(s) || pending.has(id)) return true;
    setPending((p) => new Set(p).add(id));
    try {
      const result = await onAddPlace(suggestionToStop(s));
      if (result === false) return false;
      setJustAdded((a) => new Set(a).add(id));
      return true;
    } catch {
      return false;
    } finally {
      setPending((p) => {
        const next = new Set(p);
        next.delete(id);
        return next;
      });
    }
  }

  async function addOne(s: ThemeSuggestion) {
    const ok = await add(s);
    showToast(ok ? "success" : "error", ok ? `${s.destination.name} added to your trip.` : `Couldn't add ${s.destination.name}. Please try again.`);
  }

  async function addAll() {
    let added = 0;
    for (const s of inRouteOrder(notAdded, routeEnd)) {
      // One at a time, so each stop is saved in this order.
      if (await add(s)) added++;
    }
    const failed = notAdded.length - added;
    showToast(failed ? "error" : "success", failed ? `${added} added, ${failed} couldn't be added.` : `${added} places added to your trip.`);
  }

  return createPortal(
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[1000] flex flex-col bg-[var(--color-mint-100)]">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-navy/10 bg-white px-4 py-3 sm:px-8">
        <div className="flex min-w-0 items-center gap-2">
          {theme && (
            <button type="button" onClick={() => setThemeId(null)} className="flex shrink-0 items-center gap-1 font-body text-sm font-semibold text-text-grey transition-colors hover:text-navy">
              <ArrowLeft size={14} /> Themes
            </button>
          )}
          {theme && <span className="shrink-0 text-navy/30">/</span>}
          <span className="truncate font-heading text-sm font-bold text-navy">{theme ? theme.label : "Plan by Theme"}</span>
        </div>
        <button type="button" onClick={onClose} className="flex shrink-0 items-center gap-1.5 rounded-full bg-navy/[0.04] py-2 pl-3 pr-2 font-body text-xs font-semibold text-navy transition-colors hover:bg-navy/10 sm:pl-4">
          <span className="hidden sm:inline">Back to Trip</span>
          <span className="flex h-5 w-5 items-center justify-center rounded-full"><X size={14} /></span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
        {!theme ? (
          <div className="mx-auto flex max-w-6xl flex-col gap-8">
            <div className="flex flex-col gap-3 text-center">
              <h1 className="font-heading text-3xl font-bold text-navy sm:text-4xl">What kind of trip is this?</h1>
              <p className="mx-auto max-w-xl font-body text-base text-text-grey">
                Pick a theme and we&rsquo;ll show the places in Kerala that suit it best — then add the ones you like to your route.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TRIP_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => chooseTheme(t.id)}
                  className={cn(
                    "flex flex-col items-start gap-2 rounded-2xl border bg-white p-5 text-left shadow-sm transition-shadow hover:shadow-md",
                    selected?.id === t.id ? "border-orange ring-2 ring-orange/20" : "border-navy/10"
                  )}
                >
                  <span className="text-3xl" aria-hidden>{t.emoji}</span>
                  <p className="font-heading text-base font-bold text-navy">{t.label}</p>
                  <p className="font-body text-sm text-text-grey">{t.tagline}</p>
                  <p className="mt-auto pt-1 font-body text-xs font-semibold text-orange">
                    {t.places.length} places{selected?.id === t.id ? " · Your theme" : ""}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto flex max-w-6xl flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-body text-xs font-semibold uppercase tracking-wide text-orange">
                  <span aria-hidden>{theme.emoji}</span> Theme
                </p>
                <h1 className="font-heading text-2xl font-bold text-navy sm:text-3xl">{theme.label}</h1>
                <p className="mt-1 max-w-2xl font-body text-sm text-text-grey">{theme.tagline}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {theme.experiences.map((e) => (
                    <span key={e} className="rounded-full bg-white px-3 py-1 font-body text-xs font-medium text-navy shadow-sm">{e}</span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={addAll}
                disabled={notAdded.length === 0 || pending.size > 0}
                className="inline-flex items-center gap-1.5 rounded-full bg-orange px-5 py-2.5 font-body text-sm font-semibold text-white transition-colors hover:bg-orange/90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {pending.size > 0 ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                {notAdded.length === 0 ? "All places added" : `Add all ${notAdded.length} places`}
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {suggestions.map((s, i) => {
                const added = isAdded(s);
                const busy = pending.has(s.destination.id);
                return (
                  <ThemePlaceCard key={s.destination.id} suggestion={s} rank={i + 1}>
                    <button
                      type="button"
                      onClick={() => addOne(s)}
                      disabled={added || busy}
                      className={cn(
                        "mt-auto inline-flex w-fit items-center gap-1.5 rounded-full px-4 py-2 font-body text-sm font-semibold transition-colors",
                        added ? "bg-mint/50 text-navy" : "bg-navy text-white hover:bg-navy/90",
                        busy && "opacity-60"
                      )}
                    >
                      {added ? <Check size={14} /> : busy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                      {added ? "Added to trip" : "Add to trip"}
                    </button>
                  </ThemePlaceCard>
                );
              })}
            </div>

            <p className="font-body text-xs text-text-grey">
              Suggestions and nights are guidance for planning. You can change nights, reorder or remove places on the trip page.
            </p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} className="fixed inset-x-0 bottom-5 z-[1300] flex justify-center px-4">
            <div role="status" className={cn("flex items-center gap-2 rounded-full px-4 py-2.5 font-body text-sm font-semibold shadow-lg", toast.type === "success" ? "bg-navy text-white" : "bg-destructive text-white")}>
              {toast.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              {toast.message}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>,
    document.body
  );
}
