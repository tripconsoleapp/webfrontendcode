"use client";

/**
 * Shared trip draft for the /plan module (Phase 1). One context, backed by
 * localStorage (best-effort — the module must keep working if storage is
 * unavailable, e.g. private browsing). Self-contained: does not read or
 * write lib/listing-draft.ts's sessionStorage key.
 *
 * Storage is keyed per user (see storageKeyFor below) so two accounts in
 * the same browser never read or overwrite each other's draft — the same
 * identity the dashboard and the booking request mock use (see
 * lib/plan/api-mock.ts, lib/plan/trips.ts).
 *
 * The persisted draft itself lives in a per-user external store (read via
 * useSyncExternalStore) rather than state hydrated inside a useEffect —
 * that keeps the server-rendered snapshot (always EMPTY_DRAFT, since
 * localStorage doesn't exist on the server) and the client's real,
 * localStorage-backed value consistent without a manual "hydrated" flag
 * or a setState call inside an effect. getDraftStore() below hands out one
 * such store per userId, cached so repeated mounts for the same user reuse
 * the same in-memory state instead of re-reading localStorage each time.
 */

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useAuth } from "@/lib/auth-context";
import {
  EMPTY_DRAFT,
  EMPTY_GROUP,
  EMPTY_SERVICES,
  type BudgetBasis,
  type DayMealPlan,
  type EntryMode,
  type GroupComposition,
  type ManualItinerary,
  type RoomPlan,
  type TripDraft,
  type TripType,
  type VehicleSelection,
} from "./types";

function storageKeyFor(userId: string): string {
  return `tripconsole:plan-draft:${userId}`;
}

function loadDraft(storageKey: string): TripDraft {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return EMPTY_DRAFT;
    const parsed = JSON.parse(raw) as Partial<TripDraft>;
    return {
      ...EMPTY_DRAFT,
      ...parsed,
      group: { ...EMPTY_GROUP, ...(parsed.group ?? {}) },
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      services: {
        ...EMPTY_SERVICES,
        ...(parsed.services ?? {}),
      },
    };
  } catch {
    return EMPTY_DRAFT;
  }
}

function saveDraft(storageKey: string, draft: TripDraft) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(draft));
  } catch {
    // localStorage unavailable (private mode, quota, disabled) — the
    // module must still work for the rest of the session without it.
  }
}

/** One-off read for non-React callers (lib/plan/trips.ts's dashboard
 *  aggregation) — reads straight from storage rather than through the
 *  React store cache below, so it works with no TripDraftProvider mounted
 *  and never risks returning a different user's in-memory draft. */
export function readDraftForUser(userId: string): TripDraft {
  if (typeof window === "undefined") return EMPTY_DRAFT;
  return loadDraft(storageKeyFor(userId));
}

// --- per-user external store -------------------------------------
// One store per userId, cached in this map so switching between two
// accounts in the same tab (or remounting /plan for the same account)
// reuses in-memory state instead of silently handing one account's
// draft to another — see this file's header comment.
interface DraftStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => TripDraft;
  getServerSnapshot: () => TripDraft;
  update: (updater: (draft: TripDraft) => TripDraft) => void;
}

const storeCache = new Map<string, DraftStore>();

function getDraftStore(userId: string): DraftStore {
  const cached = storeCache.get(userId);
  if (cached) return cached;

  const storageKey = storageKeyFor(userId);
  let currentDraft: TripDraft = typeof window === "undefined" ? EMPTY_DRAFT : loadDraft(storageKey);
  const listeners = new Set<() => void>();

  const store: DraftStore = {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot() {
      return currentDraft;
    },
    getServerSnapshot() {
      return EMPTY_DRAFT;
    },
    update(updater) {
      currentDraft = updater(currentDraft);
      saveDraft(storageKey, currentDraft);
      for (const listener of listeners) listener();
    },
  };
  storeCache.set(userId, store);
  return store;
}

interface TripDraftContextValue {
  draft: TripDraft;
  /** False while auth status is still "loading" — the per-user draft store
   *  above briefly resolves to the "guest" bucket during that window, which
   *  looks like an empty draft even when the real user's draft isn't. Pages
   *  that render an "empty" state from the draft should wait for this to
   *  be true first (show a skeleton instead) rather than flash empty. */
  isHydrated: boolean;
  setTripType: (tripType: TripType) => void;
  setEntryMode: (entryMode: EntryMode) => void;
  setRoughDays: (days: number | null) => void;
  addPlace: (placeId: string) => void;
  removePlace: (placeId: string) => void;
  /** Replaces the whole cart — used by "Use this route" (Ready routes), a
   *  one-click adopt of a curated itinerary, as opposed to addPlace's
   *  incremental add-one-at-a-time editing. */
  setCart: (placeIds: string[]) => void;
  setGroup: (partial: Partial<GroupComposition>) => void;
  setStartDate: (date: string | null) => void;
  setEndDate: (date: string | null) => void;
  setStartLocation: (location: string) => void;
  setReturnToStart: (value: boolean) => void;
  setNightStay: (nightIndex: number, patch: { stayId?: string | null; roomPlan?: RoomPlan | null; earlyArrival?: boolean }) => void;
  setVehicleSelections: (selections: VehicleSelection[]) => void;
  setDayMeal: (dayIndex: number, patch: Partial<Omit<DayMealPlan, "dayIndex">>) => void;
  toggleActivity: (activityId: string) => void;
  setBudget: (perHead: number | null, basis: BudgetBasis) => void;
  setExtraSeatsArranged: (value: boolean) => void;
  setEstimateGeneratedAt: (iso: string) => void;
  setManualItinerary: (next: ManualItinerary) => void;
  reset: () => void;
}

const TripDraftContext = createContext<TripDraftContextValue | null>(null);

export function TripDraftProvider({ children }: { children: ReactNode }) {
  const { user, status } = useAuth();
  const isHydrated = status !== "loading";
  const userId = user?.userId ?? "guest";
  const store = useMemo(() => getDraftStore(userId), [userId]);
  const draft = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);

  const setTripType = useCallback(
    (tripType: TripType) => store.update((d) => ({ ...d, tripType })),
    [store]
  );
  const setEntryMode = useCallback(
    (entryMode: EntryMode) => store.update((d) => ({ ...d, entryMode })),
    [store]
  );
  const setRoughDays = useCallback(
    (roughDays: number | null) => store.update((d) => ({ ...d, roughDays })),
    [store]
  );
  const addPlace = useCallback(
    (placeId: string) =>
      store.update((d) => (d.cart.includes(placeId) ? d : { ...d, cart: [...d.cart, placeId] })),
    [store]
  );
  const removePlace = useCallback(
    (placeId: string) =>
      store.update((d) => ({ ...d, cart: d.cart.filter((id) => id !== placeId) })),
    [store]
  );
  const setCart = useCallback(
    (placeIds: string[]) => store.update((d) => ({ ...d, cart: placeIds })),
    [store]
  );
  const setGroup = useCallback(
    (partial: Partial<GroupComposition>) =>
      store.update((d) => {
        const merged = { ...d.group, ...partial };
        const total = merged.boys + merged.girls + merged.staff;
        return { ...d, group: { ...merged, total } };
      }),
    [store]
  );
  const setStartDate = useCallback(
    (date: string | null) => store.update((d) => ({ ...d, startDate: date })),
    [store]
  );
  const setEndDate = useCallback(
    (date: string | null) => store.update((d) => ({ ...d, endDate: date })),
    [store]
  );
  const setStartLocation = useCallback(
    (startLocation: string) => store.update((d) => ({ ...d, startLocation })),
    [store]
  );
  const setReturnToStart = useCallback(
    (returnToStart: boolean) => store.update((d) => ({ ...d, returnToStart })),
    [store]
  );
  const setNightStay = useCallback(
    (nightIndex: number, patch: { stayId?: string | null; roomPlan?: RoomPlan | null; earlyArrival?: boolean }) =>
      store.update((d) => {
        const existingIndex = d.services.stays.findIndex((n) => n.nightIndex === nightIndex);
        const base = existingIndex >= 0 ? d.services.stays[existingIndex] : { nightIndex, stayId: null, roomPlan: null, earlyArrival: false };
        const next = { ...base, ...patch };
        const stays =
          existingIndex >= 0
            ? d.services.stays.map((n, i) => (i === existingIndex ? next : n))
            : [...d.services.stays, next];
        return { ...d, services: { ...d.services, stays } };
      }),
    [store]
  );
  const setVehicleSelections = useCallback(
    (selections: VehicleSelection[]) =>
      store.update((d) => ({ ...d, services: { ...d.services, vehicles: selections } })),
    [store]
  );
  const setDayMeal = useCallback(
    (dayIndex: number, patch: Partial<Omit<DayMealPlan, "dayIndex">>) =>
      store.update((d) => {
        const existingIndex = d.services.meals.findIndex((m) => m.dayIndex === dayIndex);
        const base = existingIndex >= 0 ? d.services.meals[existingIndex] : { dayIndex, breakfast: false, lunch: true, dinner: false, tier: "budget" as const };
        const next = { ...base, ...patch };
        const meals =
          existingIndex >= 0
            ? d.services.meals.map((m, i) => (i === existingIndex ? next : m))
            : [...d.services.meals, next];
        return { ...d, services: { ...d.services, meals } };
      }),
    [store]
  );
  const toggleActivity = useCallback(
    (activityId: string) =>
      store.update((d) => {
        const activities = d.services.activities.includes(activityId)
          ? d.services.activities.filter((id) => id !== activityId)
          : [...d.services.activities, activityId];
        return { ...d, services: { ...d.services, activities } };
      }),
    [store]
  );
  const setBudget = useCallback(
    (perHead: number | null, basis: BudgetBasis) =>
      store.update((d) => ({ ...d, budgetPerHead: perHead, budgetBasis: basis })),
    [store]
  );
  const setExtraSeatsArranged = useCallback(
    (value: boolean) => store.update((d) => ({ ...d, services: { ...d.services, extraSeatsArranged: value } })),
    [store]
  );
  const setEstimateGeneratedAt = useCallback(
    (iso: string) => store.update((d) => (d.estimateGeneratedAt ? d : { ...d, estimateGeneratedAt: iso })),
    [store]
  );
  const setManualItinerary = useCallback(
    (next: ManualItinerary) => store.update((d) => ({ ...d, manualItinerary: next })),
    [store]
  );
  const reset = useCallback(() => store.update(() => EMPTY_DRAFT), [store]);

  const value = useMemo<TripDraftContextValue>(
    () => ({
      draft,
      isHydrated,
      setTripType,
      setEntryMode,
      setRoughDays,
      addPlace,
      removePlace,
      setCart,
      setGroup,
      setStartDate,
      setEndDate,
      setStartLocation,
      setReturnToStart,
      setNightStay,
      setVehicleSelections,
      setDayMeal,
      toggleActivity,
      setBudget,
      setExtraSeatsArranged,
      setEstimateGeneratedAt,
      setManualItinerary,
      reset,
    }),
    [
      draft,
      isHydrated,
      setTripType,
      setEntryMode,
      setRoughDays,
      addPlace,
      removePlace,
      setCart,
      setGroup,
      setStartDate,
      setEndDate,
      setStartLocation,
      setReturnToStart,
      setNightStay,
      setVehicleSelections,
      setDayMeal,
      toggleActivity,
      setBudget,
      setExtraSeatsArranged,
      setEstimateGeneratedAt,
      setManualItinerary,
      reset,
    ]
  );

  return <TripDraftContext.Provider value={value}>{children}</TripDraftContext.Provider>;
}

export function useTripDraft() {
  const ctx = useContext(TripDraftContext);
  if (!ctx) throw new Error("useTripDraft must be used within a TripDraftProvider");
  return ctx;
}
