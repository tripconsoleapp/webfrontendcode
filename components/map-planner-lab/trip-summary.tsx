"use client";

import { AlertTriangle, CalendarDays, Clock3, MapPin, Route as RouteIcon } from "lucide-react";
import { RouteLeg } from "@/lib/routing";
import { PlannerStop } from "./types";

function formatDuration(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}

/**
 * Map Planner Lab prototype — the trip summary. Every number here comes
 * straight from the `legs` the caller already computed via
 * lib/routing.ts — nothing is recalculated here. This is a ROAD-ONLY
 * planner: a leg with no road route is never folded into the totals and
 * never shown next to a km/min value that would make it look calculated
 * — it's named "Road route unavailable" and kept visually separate
 * everywhere this summary appears.
 */
export function TripSummary({
  start,
  destinations,
  legs,
  loading,
  plannedDays,
}: {
  start: PlannerStop | null;
  destinations: PlannerStop[];
  legs: RouteLeg[];
  loading: boolean;
  plannedDays?: number | null;
}) {
  const okLegs = legs.filter((l) => l.status === "ok");
  const totalDistanceKm = Math.round(okLegs.reduce((sum, l) => sum + (l.status === "ok" ? l.distanceKm : 0), 0) * 10) / 10;
  const totalDurationMin = okLegs.reduce((sum, l) => sum + (l.status === "ok" ? l.durationMin : 0), 0);
  const unavailableCount = legs.filter((l) => l.status === "unavailable").length;
  const allStops = [...(start ? [start] : []), ...destinations];

  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-5" style={{ boxShadow: "var(--tc-shadow-card)" }}>
      <h3 className="font-heading text-base font-semibold text-navy">Trip Summary</h3>

      <dl className="mt-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <dt className="flex items-center gap-1.5 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
            <MapPin size={12} /> Starting Point
          </dt>
          <dd className="truncate font-body text-sm text-navy">{start ? start.name : "Not set"}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Destinations</dt>
          <dd className="font-body text-sm text-navy">{destinations.length}</dd>
        </div>
        {plannedDays != null && (
          <div className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-1.5 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
              <CalendarDays size={12} /> Trip Duration
            </dt>
            <dd className="font-body text-sm text-navy">
              {plannedDays} day{plannedDays === 1 ? "" : "s"}
            </dd>
          </div>
        )}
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

      {legs.length > 0 && !loading && (
        <p className="mt-2 font-body text-[11px] text-text-grey">
          Estimated via OpenStreetMap road routing — not a live traffic prediction.
        </p>
      )}

      {unavailableCount > 0 && !loading && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-orange/30 bg-orange/5 px-3 py-2.5">
          <AlertTriangle size={14} className="mt-0.5 shrink-0 text-orange" />
          <p className="font-body text-xs text-navy/80">
            Road route unavailable for {unavailableCount} leg{unavailableCount === 1 ? "" : "s"} of this trip. Those legs are
            excluded from the distance and time totals above — no distance or time is invented for them.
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
    </div>
  );
}
