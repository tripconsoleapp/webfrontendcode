"use client";

import { createBrowserStore } from "./admin/browser-store";
import { ThemeSuggestion, TripTheme, TripThemeId, getTripTheme, suggestPlacesForTheme } from "./trip-themes";

/** The theme chosen for the trip being planned, kept with the rest of the
 *  trip draft in sessionStorage (resetTripDraft clears it). */
const themeStore = createBrowserStore<{ id: TripThemeId | null }>({
  key: "tripconsole:trip-theme",
  storage: "session",
  fallback: { id: null },
});

export function useSelectedTripTheme(): TripTheme | null {
  return getTripTheme(themeStore.useValue().id);
}

export function getSelectedTripTheme(): TripTheme | null {
  return getTripTheme(themeStore.get().id);
}

export function setSelectedTripTheme(id: TripThemeId | null) {
  themeStore.set(id ? { id } : null);
}

/** Set when the trip was started from a theme with no places chosen, so the
 *  destinations step opens the theme planner on its own, once. */
const AUTO_PLAN_KEY = "tripconsole:theme-autoplan";

export function requestThemeAutoPlan() {
  try {
    sessionStorage.setItem(AUTO_PLAN_KEY, "1");
  } catch {}
}

/** Whether requestThemeAutoPlan() is still waiting to be used. */
export function hasThemeAutoPlan(): boolean {
  try {
    return sessionStorage.getItem(AUTO_PLAN_KEY) === "1";
  } catch {
    return false;
  }
}

export function clearThemeAutoPlan() {
  try {
    sessionStorage.removeItem(AUTO_PLAN_KEY);
  } catch {}
}

/** The theme's places chosen on /trips/new/theme, until the destinations
 *  step puts them on the route (resetTripDraft clears them too). */
const PICKS_KEY = "tripconsole:theme-picks";

export function saveThemePicks(destinationIds: string[]) {
  try {
    sessionStorage.setItem(PICKS_KEY, JSON.stringify(destinationIds));
  } catch {}
}

/** The chosen places, once: they are cleared so a later visit to the
 *  destinations step never adds them again. */
export function takeThemePicks(): ThemeSuggestion[] {
  const theme = getSelectedTripTheme();
  if (!theme) return [];
  try {
    const ids: unknown = JSON.parse(sessionStorage.getItem(PICKS_KEY) ?? "[]");
    sessionStorage.removeItem(PICKS_KEY);
    return Array.isArray(ids) ? suggestPlacesForTheme(theme.id).filter((s) => ids.includes(s.destination.id)) : [];
  } catch {
    return [];
  }
}
