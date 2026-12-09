import { isWithinKeralaBounds } from "./geocoding";
import { BasicsSummary, getBasicsSummary, saveBasicsSummary } from "./listing-draft";

/**
 * One-shot transfer envelope from Map Planner Lab into the Organizer's real
 * trip-creation flow. This is NOT a second source of truth for trip dates or
 * destinations — it exists only to carry a just-made map plan across the one
 * navigation from Map Planner into the Destinations step, and is deleted the
 * moment it is read (successfully or not). Everything it carries is meant to
 * be written into the existing BasicsSummary / Organizer destination state
 * via the project's existing lib/listing-draft.ts functions; nothing here is
 * read directly by itinerary or hotel-stay generation.
 *
 * Deliberately excludes Map Planner's day-slot itinerary, generated
 * schedule, pricing, and any other UI state. Every handed-off destination is
 * written with a provisional nights: 1 / overnight: true — never derived
 * from Map Planner's visit-time itinerary.
 *
 * Uses its own dedicated sessionStorage key — distinct from both
 * "tripconsole:listing-draft" (Organizer draft) and
 * "tripconsole:map-planner-lab:draft:v1" (Map Planner's own draft).
 */

/** Exported so the regression script can target the exact same key
 *  without duplicating the literal, and so a future consumer can assert
 *  this module never collides with the other two draft keys. */
export const STORAGE_KEY = "tripconsole:map-planner-handoff:v1";
const ENVELOPE_VERSION = 1 as const;

/** A handoff left pending longer than a normal "plan then immediately
 *  continue into the Organizer" flow is treated as stale and never silently
 *  applied — this bounds how long a forgotten pending handoff can linger in
 *  the same tab's sessionStorage before a later, unrelated visit would pick
 *  it up. */
const MAX_AGE_MS = 30 * 60 * 1000;

export interface HandoffLocation {
  id: string;
  name: string;
  district: string;
  lat: number;
  lng: number;
}

export interface HandoffDestination extends HandoffLocation {
  nights: number;
  overnight: boolean;
}

export interface MapPlannerHandoff {
  version: typeof ENVELOPE_VERSION;
  createdAt: string;
  start: HandoffLocation;
  destinations: HandoffDestination[];
  startDate: string | null;
  endDate: string | null;
}

export interface HandoffInput {
  start: HandoffLocation;
  destinations: HandoffLocation[];
  startDate?: string | null;
  endDate?: string | null;
}

export type HandoffWriteResult =
  | { status: "ok"; handoff: MapPlannerHandoff }
  | { status: "invalid"; reason: string }
  | { status: "storage_error"; reason: string };

export type HandoffReadResult =
  | { status: "ok"; handoff: MapPlannerHandoff }
  | { status: "absent" }
  | { status: "invalid"; reason: string }
  | { status: "expired" }
  | { status: "storage_error"; reason: string };

export type DateMergeResult =
  | { status: "merged"; startDate: string; endDate: string }
  | { status: "skipped"; reason: string };

/** Strict YYYY-MM-DD check that also rejects impossible calendar dates
 *  (e.g. 2026-02-30), mirroring the same round-trip validation already
 *  used by the Phase D.2 date-arithmetic fix in lib/itinerary.ts and
 *  lib/hotel-stays.ts. Duplicated locally rather than imported, since
 *  those functions are not exported and this module must stay isolated. */
function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(`${value}T00:00:00`);
  return (
    !Number.isNaN(d.getTime()) &&
    d.getFullYear() === year &&
    d.getMonth() === month - 1 &&
    d.getDate() === day
  );
}

/** A "mappable" location in this app is simply a genuine geocoded place
 *  within Kerala — both Map Planner and the Organizer's own destination
 *  picker already produce this exact shape via the shared lib/geocoding.ts
 *  module (searchPlaces / reverseGeocode), so there is no separate
 *  catalogue to look names up against. This checks the real fields rather
 *  than assuming any location handed off is automatically valid. */
function isValidLocation(value: unknown): value is HandoffLocation {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    v.id.length > 0 &&
    typeof v.name === "string" &&
    v.name.length > 0 &&
    typeof v.district === "string" &&
    v.district.length > 0 &&
    typeof v.lat === "number" &&
    Number.isFinite(v.lat) &&
    typeof v.lng === "number" &&
    Number.isFinite(v.lng) &&
    isWithinKeralaBounds(v.lat, v.lng)
  );
}

function isValidDestination(value: unknown): value is HandoffDestination {
  if (!isValidLocation(value)) return false;
  const v = value as unknown as Record<string, unknown>;
  return typeof v.nights === "number" && v.nights >= 0 && typeof v.overnight === "boolean";
}

function validateEnvelopeShape(value: unknown): value is MapPlannerHandoff {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (v.version !== ENVELOPE_VERSION) return false;
  if (typeof v.createdAt !== "string" || Number.isNaN(new Date(v.createdAt).getTime())) return false;
  if (!isValidLocation(v.start)) return false;
  if (!Array.isArray(v.destinations) || !v.destinations.every(isValidDestination)) return false;
  if (v.startDate !== null && !isValidIsoDate(v.startDate)) return false;
  if (v.endDate !== null && !isValidIsoDate(v.endDate)) return false;
  return true;
}

function locationLabel(value: unknown): string {
  if (value && typeof value === "object") {
    const v = value as Record<string, unknown>;
    if (typeof v.name === "string" && v.name.length > 0) return v.name;
    if (typeof v.id === "string" && v.id.length > 0) return v.id;
  }
  return "unknown location";
}

/** Validates a prospective handoff's raw inputs before anything is written.
 *  Never matches against a fixed catalogue — there isn't one for freely
 *  added destinations in this app. If any single location fails, the
 *  whole handoff is rejected (never a partial write, never a silently
 *  dropped destination) and the reason names the specific unmatched
 *  location. */
export function validateHandoffInput(input: HandoffInput): { valid: true } | { valid: false; reason: string } {
  if (!input || typeof input !== "object") {
    return { valid: false, reason: "Handoff input is missing." };
  }
  if (!isValidLocation(input.start)) {
    return {
      valid: false,
      reason: `Start location "${locationLabel(input.start)}" is missing required fields or falls outside the supported area.`,
    };
  }
  if (!Array.isArray(input.destinations)) {
    return { valid: false, reason: "Destinations must be a list." };
  }
  for (const destination of input.destinations) {
    if (!isValidLocation(destination)) {
      return {
        valid: false,
        reason: `Destination "${locationLabel(destination)}" is missing required fields or falls outside the supported area — the plan was not handed off.`,
      };
    }
  }
  return { valid: true };
}

/** Writes a validated one-shot handoff envelope. Every destination is
 *  written with nights: 1 and overnight: true regardless of what the
 *  caller passes — those provisional defaults are owned by this function,
 *  never derived from Map Planner's day-slot itinerary or visit
 *  frequency, and the Organizer is expected to review/adjust them in its
 *  existing destination-editing UI. Start/destination data is all-or-
 *  nothing; invalid or missing dates simply aren't carried (the rest of
 *  the handoff still succeeds). */
export function writeMapPlannerHandoff(input: HandoffInput): HandoffWriteResult {
  const check = validateHandoffInput(input);
  if (check.valid === false) return { status: "invalid", reason: check.reason };

  const startDate = isValidIsoDate(input.startDate ?? null) ? (input.startDate as string) : null;
  const endDate = isValidIsoDate(input.endDate ?? null) ? (input.endDate as string) : null;

  const handoff: MapPlannerHandoff = {
    version: ENVELOPE_VERSION,
    createdAt: new Date().toISOString(),
    start: {
      id: input.start.id,
      name: input.start.name,
      district: input.start.district,
      lat: input.start.lat,
      lng: input.start.lng,
    },
    destinations: input.destinations.map((d) => ({
      id: d.id,
      name: d.name,
      district: d.district,
      lat: d.lat,
      lng: d.lng,
      nights: 1,
      overnight: true,
    })),
    startDate,
    endDate,
  };

  if (typeof window === "undefined") {
    return { status: "storage_error", reason: "No browser storage available." };
  }
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(handoff));
    return { status: "ok", handoff };
  } catch (err) {
    return {
      status: "storage_error",
      reason: err instanceof Error ? err.message : "Could not write the handoff to sessionStorage.",
    };
  }
}

/** Reads the pending handoff, if any, and unconditionally clears it before
 *  returning — success, invalid, or expired. This guarantees a second call
 *  (a refresh, a back-navigation, a retry) always sees "absent" and can
 *  never reapply an already-consumed or already-rejected handoff, and that
 *  a corrupt/expired envelope never lingers to be misread later. */
export function readAndConsumeMapPlannerHandoff(): HandoffReadResult {
  if (typeof window === "undefined") {
    return { status: "absent" };
  }

  let raw: string | null;
  try {
    raw = window.sessionStorage.getItem(STORAGE_KEY);
  } catch (err) {
    return {
      status: "storage_error",
      reason: err instanceof Error ? err.message : "Could not read the handoff from sessionStorage.",
    };
  }
  if (!raw) return { status: "absent" };

  // Whatever is found, this key must never be read again — clear it before
  // parsing/validating so a throw below can't leave it pending forever.
  clearMapPlannerHandoff();

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { status: "invalid", reason: "Stored handoff was not valid JSON." };
  }

  if (!validateEnvelopeShape(parsed)) {
    return { status: "invalid", reason: "Stored handoff did not match the expected shape." };
  }

  const ageMs = Date.now() - new Date(parsed.createdAt).getTime();
  if (ageMs > MAX_AGE_MS) {
    return { status: "expired" };
  }

  return { status: "ok", handoff: parsed };
}

/** Explicitly discards a pending handoff without reading it. */
export function clearMapPlannerHandoff(): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/** Overlays only startDate/endDate onto whatever BasicsSummary already
 *  exists — every other field (trip name, type, participants, ...) is
 *  preserved untouched. Both dates must be present, genuine YYYY-MM-DD
 *  calendar dates, and endDate >= startDate, or nothing is written and a
 *  clear reason is returned instead. This is independent of
 *  writeMapPlannerHandoff/readAndConsumeMapPlannerHandoff — it is never
 *  triggered automatically by writing or reading the envelope. A future
 *  "Use This Plan" action is expected to call this explicitly, at the
 *  moment the organizer deliberately adopts the plan, not merely because
 *  Map Planner was opened. */
export function mergeMapPlannerDatesIntoBasics(
  startDate: string | null | undefined,
  endDate: string | null | undefined
): DateMergeResult {
  if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
    return { status: "skipped", reason: "Start date and end date must both be set and valid to merge." };
  }
  if (endDate < startDate) {
    return { status: "skipped", reason: "End date cannot be before the start date." };
  }

  const existing = getBasicsSummary();
  const base: BasicsSummary = existing ?? {
    tripName: "Untitled Trip",
    participantCount: 0,
    startDate: "",
    endDate: "",
  };
  saveBasicsSummary({ ...base, startDate, endDate });
  return { status: "merged", startDate, endDate };
}
