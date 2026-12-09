"use client";

import { AlertTriangle, CalendarDays, Clock3, MapPin, Route as RouteIcon } from "lucide-react";
import { RouteLeg } from "@/lib/routing";
import { PlannerStop, ItineraryDay } from "./types";
import { estimateDaysDriveMinutes } from "./itinerary-panel";
import { formatDisplayDate } from "./trip-dates-selector";

function formatDuration(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}

interface TripOverviewProps {
  start: PlannerStop | null;
  destinations: PlannerStop[];
  legs: RouteLeg[];
  loading: boolean;
  tripStartDate: string | null;
  tripEndDate: string | null;
  tripDurationDays: number | null;
  itinerary: ItineraryDay[] | null;
  legLookup: Map<string, number>;
}

/**
 * Map Planner Lab Phase 4 — the "Review Trip" tab. Pulls together
 * everything already computed elsewhere (route legs, per-day drive
 * estimates) into one read-friendly summary; it never recalculates a
 * distance, time, or route status differently than the Plan Route /
 * Itinerary tabs do, and never invents a figure for an unavailable leg
 * or an ungenerated itinerary.
 */
export function TripOverview({ start, destinations, legs, loading, tripStartDate, tripEndDate, tripDurationDays, itinerary, legLookup }: TripOverviewProps) {
  const stopById = new Map(destinations.map((s) => [s.id, s]));
  const allStops = [...(start ? [start] : []), ...destinations];
  const okLegs = legs.filter((l) => l.status === "ok");
  const totalDistanceKm = Math.round(okLegs.reduce((sum, l) => sum + (l.status === "ok" ? l.distanceKm : 0), 0) * 10) / 10;
  const totalDurationMin = okLegs.reduce((sum, l) => sum + (l.status === "ok" ? l.durationMin : 0), 0);
  const unavailableCount = legs.length - okLegs.length;
  const dayResults = itinerary ? estimateDaysDriveMinutes(itinerary, legLookup, start?.id ?? null) : [];

  if (!start && destinations.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-navy/20 px-5 py-10 text-center">
        <RouteIcon size={20} className="text-navy/30" />
        <p className="font-body text-sm text-text-grey">
          Nothing planned yet. Set a starting point and add a few destinations — this tab will fill in as you go.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border border-navy/10 bg-white p-5" style={{ boxShadow: "var(--tc-shadow-card)" }}>
        <h3 className="font-heading text-base font-semibold text-navy">Trip Information</h3>
        <dl className="mt-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-1.5 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
              <MapPin size={12} /> Starting Point
            </dt>
            <dd className="truncate font-body text-sm text-navy">{start ? start.name : "Not set"}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-1.5 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
              <CalendarDays size={12} /> Trip Dates
            </dt>
            <dd className="truncate font-body text-sm text-navy">
              {tripStartDate && tripEndDate ? `${formatDisplayDate(tripStartDate)} – ${formatDisplayDate(tripEndDate)}` : "Not set"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Total Days</dt>
            <dd className="font-body text-sm text-navy">{tripDurationDays != null ? `${tripDurationDays} day${tripDurationDays === 1 ? "" : "s"}` : "Not set"}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Destinations</dt>
            <dd className="font-body text-sm text-navy">{destinations.length}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-navy/10 bg-white p-5" style={{ boxShadow: "var(--tc-shadow-card)" }}>
        <h3 className="font-heading text-base font-semibold text-navy">Route Information</h3>

        {allStops.length > 0 && (
          <ol className="mt-3 flex flex-col gap-1.5">
            {allStops.map((stop, i) => (
              <li key={stop.id} className="flex items-center gap-2 font-body text-sm text-navy">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white ${i === 0 && start ? "bg-navy" : "bg-orange"}`}
                >
                  {i === 0 && start ? "S" : i}
                </span>
                <span className="truncate">{stop.name}</span>
              </li>
            ))}
          </ol>
        )}

        <dl className="mt-4 flex flex-col gap-2.5 border-t border-navy/10 pt-3">
          <div className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-1.5 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
              <RouteIcon size={12} /> Total Road Distance
            </dt>
            <dd className="font-body text-sm text-navy">{loading ? "Calculating..." : legs.length > 0 ? `~${totalDistanceKm} km` : "—"}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-1.5 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
              <Clock3 size={12} /> Est. Total Driving Time
            </dt>
            <dd className="font-body text-sm text-navy">{loading ? "Calculating..." : legs.length > 0 ? `~${formatDuration(totalDurationMin)}` : "—"}</dd>
          </div>
        </dl>

        {unavailableCount > 0 && !loading && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-orange/30 bg-orange/5 px-3 py-2.5">
            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-orange" />
            <p className="font-body text-xs text-navy/80">
              Road route unavailable for {unavailableCount} leg{unavailableCount === 1 ? "" : "s"} of this trip. Those legs are
              excluded from the distance and time totals above &mdash; no distance or time is invented for them.
            </p>
          </div>
        )}

        {allStops.length > 1 && legs.length > 0 && (
          <div className="mt-4 border-t border-navy/10 pt-3">
            <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Leg by Leg</p>
            <ul className="mt-2 flex flex-col gap-2">
              {legs.map((leg, i) => (
                <li key={i} className="flex items-center justify-between gap-2 font-body text-xs">
                  <span className="min-w-0 truncate text-navy/80">
                    {allStops[i]?.name ?? "?"} &rarr; {allStops[i + 1]?.name ?? "?"}
                  </span>
                  <span className={leg.status === "ok" ? "shrink-0 text-navy" : "shrink-0 font-medium text-orange"}>
                    {leg.status === "ok" ? `${leg.distanceKm} km · ${formatDuration(leg.durationMin)}` : "Road route unavailable"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-navy/10 bg-white p-5" style={{ boxShadow: "var(--tc-shadow-card)" }}>
        <h3 className="font-heading text-base font-semibold text-navy">Daily Itinerary</h3>
        {itinerary === null ? (
          <p className="mt-2 font-body text-sm text-text-grey">No itinerary generated yet &mdash; build one from the Itinerary tab.</p>
        ) : (
          <div className="mt-3 flex flex-col gap-3">
            {itinerary.map((day, i) => {
              const { minutes, partial } = dayResults[i] ?? { minutes: 0, partial: false };
              return (
                <div key={day.id} className="rounded-xl border border-navy/10 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-heading text-sm font-semibold text-navy">{day.name}</p>
                    {day.items.length > 0 && minutes > 0 && (
                      <p className="flex shrink-0 items-center gap-1 font-body text-xs text-text-grey">
                        <Clock3 size={11} /> ~{formatDuration(minutes)}
                        {partial ? " (partial)" : ""}
                      </p>
                    )}
                  </div>
                  {day.items.length === 0 ? (
                    <p className="mt-1.5 font-body text-xs text-text-grey">No destinations scheduled for this day.</p>
                  ) : (
                    <ul className="mt-2 flex flex-col gap-1">
                      {day.items.map((item, idx) => (
                        <li key={`${item.stopId}-${idx}`} className="flex items-center gap-2 font-body text-xs text-navy/80">
                          <span className="w-12 shrink-0 text-navy/50">{item.time || "--:--"}</span>
                          <span className="truncate">{stopById.get(item.stopId)?.name ?? "Unknown stop"}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
