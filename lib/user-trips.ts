"use client";

/**
 * Per-account trip storage — the ONLY place the dashboard, My Trips and
 * Wallet should read a user's trips from. Until a real backend endpoint
 * exists, this reads/writes a slice of localStorage keyed by the session
 * user's id, so two different accounts in the same browser never see each
 * other's trips (unlike the old hardcoded MOCK_TRIPS import).
 *
 * TODO(backend): replace `readUserTrips`/`writeUserTrips` below with a real
 * `GET /trips?organizerId=...` / the equivalent write calls once that
 * endpoint exists. Every caller of `getTripsForUser`/`saveDraftTrip`/
 * `setTripStatus` keeps working unchanged — only this module's internals
 * would need to change.
 */

import { Trip, TripStatus, MOCK_TRIPS } from "./mock-trips";
import type { SessionUser } from "./auth-context";

const STORAGE_PREFIX = "tripconsole:user-trips:";

const DRAFT_FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80";

function storageKey(userId: string) {
  return `${STORAGE_PREFIX}${userId}`;
}

function readUserTrips(userId: string): Trip[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    const parsed = raw ? (JSON.parse(raw) as Trip[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeUserTrips(userId: string, trips: Trip[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(trips));
  } catch {
    // localStorage unavailable (private browsing / quota) — trips just
    // won't persist across reloads; in-memory state for this render
    // still works fine.
  }
}

/** A trip counts as Completed once its end date has passed, regardless of
 *  exactly which "confirmed" status it reached — applied at read time so
 *  every caller (dashboard, My Trips) gets the same answer without each
 *  needing to re-check dates itself. Draft trips are never auto-completed
 *  this way; an abandoned draft just stays a draft. */
function withDerivedStatus(trip: Trip): Trip {
  const isConfirmed = trip.status === "submitted" || trip.status === "verified" || trip.status === "paid";
  if (!isConfirmed) return trip;
  const isPast = new Date(`${trip.endDate}T00:00:00`).getTime() < Date.now();
  return isPast ? { ...trip, status: "complete" } : trip;
}

/** The single read path for a user's trips. Pass `{ demo: true }` (wired to
 *  the dashboard's `?demo=1` query param) to show the fixed MOCK_TRIPS
 *  dataset for presentations — every other caller, and every caller
 *  without that flag, only ever sees this account's own real trips
 *  (an empty list for a brand-new account, never someone else's). */
export function getTripsForUser(user: SessionUser | null, options?: { demo?: boolean }): Trip[] {
  if (options?.demo) return MOCK_TRIPS;
  if (!user) return [];
  return readUserTrips(user.userId).map(withDerivedStatus);
}

export const BUILDER_STEP_LABELS = ["Trip Basics", "Destinations & Route", "Services", "Itinerary", "Final Review"];

export interface DraftTripInput {
  id: string;
  name: string;
  location: string;
  startDate: string;
  endDate: string;
  travelers: number;
  imageUrl?: string;
  tags?: string[];
  /** 0-based — matches CreateStepper's `activeIndex` (0 = Basics ... 4 = Review). */
  stepIndex: number;
}

/** Upserts the in-progress trip as a draft — called from CreateStepper
 *  every time the organizer is on a builder step, so "Continue where you
 *  left off" always reflects where they actually are. A trip that has
 *  already moved past "draft" (submitted/paid/etc.) is left alone — the
 *  builder's autosave never un-submits a trip. */
export function saveDraftTrip(userId: string, input: DraftTripInput) {
  const trips = readUserTrips(userId);
  const existing = trips.find((t) => t.id === input.id);
  if (existing && existing.status !== "draft") return;

  const progress = Math.min(100, (input.stepIndex + 1) * 20);
  const draft: Trip = {
    id: input.id,
    name: input.name || "Untitled Trip",
    location: input.location || "Route not set yet",
    startDate: input.startDate,
    endDate: input.endDate,
    travelers: input.travelers,
    status: "draft",
    progress,
    imageUrl: input.imageUrl || existing?.imageUrl || DRAFT_FALLBACK_IMAGE,
    tags: input.tags ?? existing?.tags ?? [],
    currentStepLabel: BUILDER_STEP_LABELS[input.stepIndex] ?? BUILDER_STEP_LABELS[0],
    lastEditedAt: new Date().toISOString(),
  };

  const next = existing ? trips.map((t) => (t.id === input.id ? draft : t)) : [...trips, draft];
  writeUserTrips(userId, next);
}

/** Marks a trip's lifecycle status directly — called once a trip is
 *  actually submitted (see submission-processing.tsx), not by the
 *  builder's per-step draft autosave above. */
export function setTripStatus(userId: string, tripId: string, status: TripStatus) {
  const trips = readUserTrips(userId);
  if (!trips.some((t) => t.id === tripId)) return;
  writeUserTrips(
    userId,
    trips.map((t) => (t.id === tripId ? { ...t, status, lastEditedAt: new Date().toISOString() } : t))
  );
}

/** The most recently edited draft, if any — what the dashboard hero's
 *  "Continue where you left off" should point at when a user has more
 *  than one unfinished draft sitting in storage. */
export function getMostRecentDraft(trips: Trip[]): Trip | null {
  const drafts = trips.filter((t) => t.status === "draft");
  if (drafts.length === 0) return null;
  return drafts.slice().sort((a, b) => (b.lastEditedAt ?? "").localeCompare(a.lastEditedAt ?? ""))[0];
}
