"use client";

import { AlertTriangle, ArrowDown, ArrowUp, Clock3, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RouteLeg } from "@/lib/routing";
import { PlannerStop, ItineraryDay } from "./types";
import { addDaysISO, formatDisplayDate } from "./trip-dates-selector";

const MAX_DRIVE_MIN_PER_DAY = 240; // 4 hours — a soft cap; sightseeing time still needs to fit in the day too
const MAX_STOPS_PER_DAY = 4;
const SLOT_TIMES = ["09:00", "13:00", "16:00", "18:00"];

function formatDuration(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}

/** Keyed by `${fromStopId}>${toStopId}` (road-trip order), value = that
 *  leg's OSRM driving minutes. Only ever built from "ok" legs — an
 *  unavailable leg contributes nothing, never a guessed number. */
export function buildLegDurationLookup(start: PlannerStop | null, destinations: PlannerStop[], legs: RouteLeg[]): Map<string, number> {
  const allIds = [start?.id ?? null, ...destinations.map((d) => d.id)];
  const map = new Map<string, number>();
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i];
    if (leg.status !== "ok") continue;
    const fromId = allIds[i];
    const toId = allIds[i + 1];
    if (fromId && toId) map.set(`${fromId}>${toId}`, leg.durationMin);
  }
  return map;
}

/** Roads are driven the same either direction, so a reversed pair still
 *  finds the lookup entry; a pair the lookup has no entry for at all
 *  (e.g. after moving stops across days into a combination that was
 *  never routed) resolves to `undefined`, never a guess. */
function lookupLegMinutes(a: string, b: string, legLookup: Map<string, number>): number | undefined {
  return legLookup.get(`${a}>${b}`) ?? legLookup.get(`${b}>${a}`);
}

/** Estimated driving time per day, attributing each day the journey legs
 *  actually associated with it: the leg from wherever the traveler was
 *  at the end of the PREVIOUS day (or the trip's starting point, for the
 *  first day that has any stops) into this day's first stop, plus the
 *  legs between this day's own stops in order. An empty day contributes
 *  nothing and doesn't move the traveler, so the day after it still
 *  measures its entry leg from the last real stop before it.
 *
 *  Walking through Kottayam → Thekkady → Munnar → Kochi with
 *  Day 1 = [Thekkady] and Day 2 = [Munnar, Kochi]:
 *  Day 1 gets Kottayam→Thekkady, Day 2 gets Thekkady→Munnar + Munnar→Kochi
 *  — every leg counted exactly once, never doubled, never invented when
 *  a leg is missing from `legLookup` (`partial` flags that instead). */
export function estimateDaysDriveMinutes(
  days: ItineraryDay[],
  legLookup: Map<string, number>,
  startId: string | null
): { minutes: number; partial: boolean }[] {
  const results: { minutes: number; partial: boolean }[] = [];
  let lastStopId: string | null = startId;
  for (const day of days) {
    if (day.items.length === 0) {
      results.push({ minutes: 0, partial: false });
      continue;
    }
    let minutes = 0;
    let partial = false;
    if (lastStopId) {
      const entry = lookupLegMinutes(lastStopId, day.items[0].stopId, legLookup);
      if (entry != null) minutes += entry;
      else partial = true;
    }
    for (let i = 0; i < day.items.length - 1; i++) {
      const leg = lookupLegMinutes(day.items[i].stopId, day.items[i + 1].stopId, legLookup);
      if (leg != null) minutes += leg;
      else partial = true;
    }
    results.push({ minutes, partial });
    lastStopId = day.items[day.items.length - 1].stopId;
  }
  return results;
}

/**
 * Map Planner Lab Phase 2 — a basic, fully editable day-wise itinerary
 * builder, improved to actually use road-driving-time data: destinations
 * are distributed across `dayCount` days so no single day is handed an
 * unrealistic amount of driving (a soft 4-hour cap, or 4 stops,
 * whichever comes first) — never an AI-optimized route, just an even,
 * time-aware starting point the Organizer reorders, retimes, or
 * reassigns freely afterward. Everything about it stays editable: day
 * names, visit times, which destinations land on which day, their order
 * within a day, and the number of days. No real opening hours,
 * availability, or verified schedule is implied anywhere here.
 */
export function generateInitialItinerary(destinations: PlannerStop[], legs: RouteLeg[], dayCount: number): ItineraryDay[] {
  const count = Math.max(1, dayCount || Math.max(1, Math.ceil(destinations.length / 2)));
  const days: ItineraryDay[] = Array.from({ length: count }, (_, i) => ({
    id: `day-${Date.now().toString(36)}-${i}`,
    name: `Day ${i + 1}`,
    items: [],
  }));

  let dayIndex = 0;
  let dayDriveMin = 0;
  destinations.forEach((stop, i) => {
    // legs[i] is the drive from the previous point (start, or the prior
    // destination) to this destination — exactly how lib/routing.ts
    // ordered them for the current [start, ...destinations] sequence.
    const legDuration = legs[i]?.status === "ok" ? legs[i].durationMin : 0;
    const wouldOverflow = dayDriveMin + legDuration > MAX_DRIVE_MIN_PER_DAY || days[dayIndex].items.length >= MAX_STOPS_PER_DAY;
    if (wouldOverflow && dayIndex < days.length - 1) {
      dayIndex++;
      dayDriveMin = 0;
    }
    dayDriveMin += legDuration;
    const slot = Math.min(days[dayIndex].items.length, SLOT_TIMES.length - 1);
    days[dayIndex].items.push({ stopId: stop.id, time: SLOT_TIMES[slot] });
  });

  return days;
}

/** Resizing the trip-duration setting never silently drops a destination
 *  or an itinerary entry: growing just appends empty days; shrinking
 *  merges every item from the removed days into the last day that's
 *  kept, and reports exactly what moved so the Organizer can rearrange
 *  from there. */
export function resizeItinerary(days: ItineraryDay[], newCount: number): { days: ItineraryDay[]; message: string | null } {
  if (newCount >= days.length) {
    const extra: ItineraryDay[] = Array.from({ length: newCount - days.length }, (_, i) => ({
      id: `day-${Date.now().toString(36)}-${days.length + i}`,
      name: `Day ${days.length + i + 1}`,
      items: [],
    }));
    return { days: [...days, ...extra], message: extra.length > 0 ? `${extra.length} day${extra.length === 1 ? "" : "s"} added.` : null };
  }

  const kept = days.slice(0, newCount);
  const overflow = days.slice(newCount);
  const movedItems = overflow.flatMap((d) => d.items);
  if (movedItems.length === 0) {
    return { days: kept, message: `${overflow.length} empty day${overflow.length === 1 ? "" : "s"} removed.` };
  }
  const lastDay = kept[kept.length - 1];
  const mergedLast: ItineraryDay = { ...lastDay, items: [...lastDay.items, ...movedItems] };
  return {
    days: [...kept.slice(0, -1), mergedLast],
    message: `Trip shortened to ${newCount} day${newCount === 1 ? "" : "s"} — destinations from the removed day${overflow.length === 1 ? "" : "s"} were moved into ${mergedLast.name}. Nothing was deleted.`,
  };
}

interface ItineraryPanelProps {
  destinations: PlannerStop[];
  days: ItineraryDay[];
  onChange: (days: ItineraryDay[]) => void;
  legLookup: Map<string, number>;
  /** The trip's starting point, so the first day's entry leg (start →
   *  its first stop) can be attributed correctly. `null` when no
   *  starting point has been set. */
  startId: string | null;
  /** The trip's start date (`YYYY-MM-DD`), if one has been chosen — used
   *  only to show a calendar date next to each day's name (day index 0
   *  = this date). `null` shows no date label; the day's `name` stays
   *  the only editable, persisted label either way. */
  tripStartDate?: string | null;
}

export function ItineraryPanel({ destinations, days, onChange, legLookup, startId, tripStartDate = null }: ItineraryPanelProps) {
  const stopById = new Map(destinations.map((s) => [s.id, s]));
  const scheduledIds = new Set(days.flatMap((d) => d.items.map((i) => i.stopId)));
  const unscheduled = destinations.filter((s) => !scheduledIds.has(s.id));

  function updateDay(dayId: string, patch: Partial<ItineraryDay>) {
    onChange(days.map((d) => (d.id === dayId ? { ...d, ...patch } : d)));
  }

  function updateItemTime(dayId: string, index: number, time: string) {
    const day = days.find((d) => d.id === dayId);
    if (!day) return;
    updateDay(dayId, { items: day.items.map((it, i) => (i === index ? { ...it, time } : it)) });
  }

  function moveWithinDay(dayId: string, index: number, dir: -1 | 1) {
    const day = days.find((d) => d.id === dayId);
    if (!day) return;
    const target = index + dir;
    if (target < 0 || target >= day.items.length) return;
    const items = day.items.slice();
    [items[index], items[target]] = [items[target], items[index]];
    updateDay(dayId, { items });
  }

  function removeItem(dayId: string, index: number) {
    const day = days.find((d) => d.id === dayId);
    if (!day) return;
    updateDay(dayId, { items: day.items.filter((_, i) => i !== index) });
  }

  function moveItemToDay(fromDayId: string, index: number, toDayId: string) {
    if (fromDayId === toDayId) return;
    const fromDay = days.find((d) => d.id === fromDayId);
    if (!fromDay) return;
    const item = fromDay.items[index];
    onChange(
      days.map((d) => {
        if (d.id === fromDayId) return { ...d, items: d.items.filter((_, i) => i !== index) };
        if (d.id === toDayId) return { ...d, items: [...d.items, item] };
        return d;
      })
    );
  }

  function addUnscheduledToDay(stopId: string, dayId: string) {
    onChange(days.map((d) => (d.id === dayId ? { ...d, items: [...d.items, { stopId, time: "" }] } : d)));
  }

  function addDay() {
    const n = days.length + 1;
    onChange([...days, { id: `day-${Date.now().toString(36)}-${n}`, name: `Day ${n}`, items: [] }]);
  }

  function removeDay(dayId: string) {
    onChange(days.filter((d) => d.id !== dayId));
  }

  const dayDriveResults = estimateDaysDriveMinutes(days, legLookup, startId);

  return (
    <div className="flex flex-col gap-4">
      {unscheduled.length > 0 && (
        <div className="rounded-xl border border-orange/20 bg-orange/[0.03] p-4">
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-orange">Unscheduled</p>
          <div className="mt-2 flex flex-col gap-2">
            {unscheduled.map((stop) => (
              <div key={stop.id} className="flex items-center justify-between gap-2">
                <span className="truncate font-body text-sm text-navy">{stop.name}</span>
                {days.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) addUnscheduledToDay(stop.id, e.target.value);
                    }}
                    className="shrink-0 rounded-lg border border-navy/15 bg-white px-2 py-1 font-body text-xs text-navy focus:border-navy focus:outline-none"
                  >
                    <option value="" disabled>
                      Add to day...
                    </option>
                    {days.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {days.map((day, dayIndex) => {
        const { minutes: dayDriveMin, partial } = dayDriveResults[dayIndex];
        const tooMuchDriving = dayDriveMin > MAX_DRIVE_MIN_PER_DAY;
        const tooManyStops = day.items.length > MAX_STOPS_PER_DAY;

        return (
          <div key={day.id} className="rounded-2xl border border-navy/10 bg-white p-4" style={{ boxShadow: "var(--tc-shadow-card)" }}>
            <div className="flex items-center justify-between gap-2">
              <input
                value={day.name}
                onChange={(e) => updateDay(day.id, { name: e.target.value })}
                className="min-w-0 flex-1 rounded-lg border border-transparent px-2 py-1 font-heading text-base font-semibold text-navy hover:border-navy/15 focus:border-navy focus:outline-none"
                aria-label="Day name"
              />
              <button
                type="button"
                onClick={() => removeDay(day.id)}
                aria-label={`Remove ${day.name}`}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-destructive/70 hover:bg-destructive-soft hover:text-destructive"
              >
                <Trash2 size={14} />
              </button>
            </div>

            {tripStartDate && <p className="mt-0.5 font-body text-xs text-text-grey">{formatDisplayDate(addDaysISO(tripStartDate, dayIndex))}</p>}

            {day.items.length > 0 && dayDriveMin > 0 && (
              <p className="mt-1.5 flex items-center gap-1.5 font-body text-xs text-text-grey">
                <Clock3 size={12} className="shrink-0" />
                ~{formatDuration(dayDriveMin)} estimated driving{partial ? " (partial — some legs not estimated)" : ""}
              </p>
            )}

            {(tooMuchDriving || tooManyStops) && (
              <div className="mt-2 flex items-start gap-2 rounded-lg border border-orange/30 bg-orange/5 px-3 py-2">
                <AlertTriangle size={13} className="mt-0.5 shrink-0 text-orange" />
                <p className="font-body text-xs text-navy/80">
                  {tooMuchDriving && `This day's estimated driving (~${formatDuration(dayDriveMin)}) is quite long. `}
                  {tooManyStops && `${day.items.length} stops may be a lot for one day. `}
                  Consider moving a stop to another day.
                </p>
              </div>
            )}

            {day.items.length === 0 ? (
              <p className="mt-3 font-body text-sm text-text-grey">No destinations scheduled for this day yet.</p>
            ) : (
              <div className="mt-3 flex flex-col gap-2">
                {day.items.map((item, i) => {
                  const stop = stopById.get(item.stopId);
                  return (
                    <div
                      key={`${item.stopId}-${i}`}
                      className="flex flex-col gap-2.5 rounded-xl border border-navy/10 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2 sm:p-2.5"
                    >
                      <span className="font-body text-sm font-semibold text-navy break-words sm:min-w-0 sm:flex-1 sm:truncate sm:font-normal">
                        {stop?.name ?? "Unknown stop"}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:flex-nowrap">
                        <input
                          type="time"
                          value={item.time}
                          onChange={(e) => updateItemTime(day.id, i, e.target.value)}
                          className="h-9 shrink-0 rounded-lg border border-navy/15 px-2 font-body text-xs text-navy focus:border-navy focus:outline-none"
                          aria-label="Planned visit time"
                        />
                        <button
                          type="button"
                          onClick={() => moveWithinDay(day.id, i, -1)}
                          disabled={i === 0}
                          aria-label="Move up"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-navy/50 hover:bg-navy/5 hover:text-navy disabled:opacity-30"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveWithinDay(day.id, i, 1)}
                          disabled={i === day.items.length - 1}
                          aria-label="Move down"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-navy/50 hover:bg-navy/5 hover:text-navy disabled:opacity-30"
                        >
                          <ArrowDown size={14} />
                        </button>
                        {days.length > 1 && (
                          <select
                            value={day.id}
                            onChange={(e) => moveItemToDay(day.id, i, e.target.value)}
                            aria-label="Move to another day"
                            className="h-9 shrink-0 rounded-lg border border-navy/15 bg-white px-1.5 font-body text-[11px] text-navy focus:border-navy focus:outline-none"
                          >
                            {days.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          type="button"
                          onClick={() => removeItem(day.id, i)}
                          aria-label="Remove from itinerary"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-destructive/70 hover:bg-destructive-soft hover:text-destructive"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      <Button type="button" variant="outline" size="sm" className="w-fit gap-1.5" onClick={addDay}>
        <Plus size={14} /> Add Day
      </Button>
    </div>
  );
}
