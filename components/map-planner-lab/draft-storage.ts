import { PlannerStop, ItineraryDay } from "./types";

/** Map Planner Lab Phase 4 — frontend-only draft persistence.
 *
 * This is local browser storage ONLY: nothing here is sent to, or
 * restorable from, any account or backend. `localStorage` is scoped to
 * this origin and this browser, so the draft survives a refresh or a
 * closed tab, but not a different browser or device.
 *
 * Every write is validated against the exact shape a read will accept
 * — `saveDraft` refuses to write anything `isValidDraft` would reject,
 * so a bug in the caller can never leave a corrupt-but-"successful"
 * draft behind. Every read is defensive: a missing key, invalid JSON,
 * a wrong version, or a shape that doesn't match is treated as "no
 * draft" rather than thrown as an error — a prior version's draft, or
 * a hand-edited localStorage value, never crashes the planner. */

const STORAGE_KEY = "tripconsole:map-planner-lab:draft:v1";
const DRAFT_VERSION = 1;

export interface MapPlannerDraft {
  version: typeof DRAFT_VERSION;
  savedAt: string;
  start: PlannerStop | null;
  destinations: PlannerStop[];
  tripStartDate: string | null;
  tripEndDate: string | null;
  tripDurationDays: number | null;
  itinerary: ItineraryDay[] | null;
}

function isPlannerStop(v: unknown): v is PlannerStop {
  if (!v || typeof v !== "object") return false;
  const s = v as Record<string, unknown>;
  return (
    typeof s.id === "string" &&
    typeof s.name === "string" &&
    typeof s.district === "string" &&
    typeof s.lat === "number" &&
    typeof s.lng === "number" &&
    (s.customLabel === undefined || typeof s.customLabel === "boolean")
  );
}

function isItineraryDay(v: unknown): v is ItineraryDay {
  if (!v || typeof v !== "object") return false;
  const d = v as Record<string, unknown>;
  if (typeof d.id !== "string" || typeof d.name !== "string" || !Array.isArray(d.items)) return false;
  return d.items.every((it) => it && typeof it === "object" && typeof (it as Record<string, unknown>).stopId === "string" && typeof (it as Record<string, unknown>).time === "string");
}

export function isValidDraft(v: unknown): v is MapPlannerDraft {
  if (!v || typeof v !== "object") return false;
  const d = v as Record<string, unknown>;
  if (d.version !== DRAFT_VERSION) return false;
  if (typeof d.savedAt !== "string") return false;
  if (d.start !== null && !isPlannerStop(d.start)) return false;
  if (!Array.isArray(d.destinations) || !d.destinations.every(isPlannerStop)) return false;
  if (d.tripStartDate !== null && typeof d.tripStartDate !== "string") return false;
  if (d.tripEndDate !== null && typeof d.tripEndDate !== "string") return false;
  if (d.tripDurationDays !== null && typeof d.tripDurationDays !== "number") return false;
  if (d.itinerary !== null && (!Array.isArray(d.itinerary) || !d.itinerary.every(isItineraryDay))) return false;
  return true;
}

export function loadDraft(): MapPlannerDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidDraft(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: Omit<MapPlannerDraft, "version" | "savedAt">): boolean {
  if (typeof window === "undefined") return false;
  const full: MapPlannerDraft = { ...draft, version: DRAFT_VERSION, savedAt: new Date().toISOString() };
  if (!isValidDraft(full)) return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(full));
    return true;
  } catch {
    return false; // storage disabled, full, or otherwise unavailable — never crash the planner over it
  }
}

export function clearDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function draftHasContent(draft: Pick<MapPlannerDraft, "start" | "destinations">): boolean {
  return draft.start !== null || draft.destinations.length > 0;
}
