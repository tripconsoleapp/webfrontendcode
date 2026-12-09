"use client";

import { Input } from "@/components/ui/input";

/** Map Planner Lab Phase 4 — trip-dates helpers. Dates are stored and
 *  passed around as plain `YYYY-MM-DD` strings (no timezone, no Date
 *  object in state) so they survive JSON serialization for draft
 *  persistence and compare/sort with plain string comparison. */

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseISODate(iso: string): Date | null {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function addDaysISO(iso: string, days: number): string {
  const d = parseISODate(iso);
  if (!d) return iso;
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Inclusive day count — Dec 5 to Dec 5 is a 1-day trip, Dec 5 to Dec 6 is 2. */
export function diffDaysInclusive(startISO: string, endISO: string): number {
  const start = parseISODate(startISO);
  const end = parseISODate(endISO);
  if (!start || !end) return 0;
  return Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
}

export function formatDisplayDate(iso: string): string {
  const d = parseISODate(iso);
  if (!d) return iso;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

interface TripDatesSelectorProps {
  startDate: string | null;
  endDate: string | null;
  /** Called with the next (startDate, endDate) pair. Either side can be
   *  `null` while the other is still being picked — the caller only
   *  derives a trip duration once both are set and valid. */
  onChange: (startDate: string | null, endDate: string | null) => void;
}

/** Map Planner Lab Phase 4 — trip start/end date pickers. No default
 *  dates are ever pre-filled: until the Organizer picks both, there is
 *  nothing here that could be mistaken for a suggested or assumed date. */
export function TripDatesSelector({ startDate, endDate, onChange }: TripDatesSelectorProps) {
  const bothSet = !!startDate && !!endDate;
  const invalidRange = bothSet && endDate! < startDate!;
  const duration = bothSet && !invalidRange ? diffDaysInclusive(startDate!, endDate!) : null;

  function handleStartChange(value: string) {
    const nextStart = value || null;
    const nextEnd = nextStart && endDate && endDate < nextStart ? nextStart : endDate;
    onChange(nextStart, nextEnd);
  }

  function handleEndChange(value: string) {
    onChange(startDate, value || null);
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid grid-cols-2 gap-3">
        <Input type="date" label="Start Date" value={startDate ?? ""} onChange={(e) => handleStartChange(e.target.value)} />
        <Input
          type="date"
          label="End Date"
          value={endDate ?? ""}
          min={startDate ?? undefined}
          error={invalidRange ? "End date can't be before the start date." : undefined}
          onChange={(e) => handleEndChange(e.target.value)}
        />
      </div>
      {duration != null && (
        <p className="font-body text-xs text-navy/70">
          {duration} day{duration === 1 ? "" : "s"} &middot; {formatDisplayDate(startDate!)} &ndash; {formatDisplayDate(endDate!)}
        </p>
      )}
    </div>
  );
}
