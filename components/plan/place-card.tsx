"use client";

import { GraduationCap, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Place } from "@/lib/plan/types";
import { THEME_LABELS } from "@/lib/plan/types";

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function monthsLabel(months: number[]): string {
  if (months.length === 0) return "";
  return months.map((m) => MONTH_LABELS[m - 1]).join(", ");
}

interface PlaceCardProps {
  place: Place;
  inCart: boolean;
  onAdd: () => void;
  onRemove: () => void;
}

/**
 * A single place row. Deliberately a list row, not a bento-grid card —
 * left-aligned, one 1px border, no shadow stack. See the design rules in
 * the Phase 1 brief: this is a list of content, not identical tiles.
 */
export function PlaceCard({ place, inCart, onAdd, onRemove }: PlaceCardProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-navy/10 py-4 last:border-b-0 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h3 className="text-base font-semibold text-navy">{place.name}</h3>
          <span
            className="text-sm font-light text-text-grey"
            style={{ fontFamily: '"Noto Sans Malayalam", var(--font-body)' }}
          >
            {place.nameMl}
          </span>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {place.themes.map((theme) => (
            <Badge key={theme} variant="navy-outline" className="normal-case tracking-normal">
              {THEME_LABELS[theme]}
            </Badge>
          ))}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-grey">
          <span className="flex items-center gap-1 tabular-nums">
            <Clock size={14} />
            About {place.visitHours}h
          </span>
          {place.studentFriendly && (
            <span className="flex items-center gap-1">
              <GraduationCap size={14} />
              Student friendly
            </span>
          )}
          {place.bestMonths.length > 0 && (
            <span>Best: {monthsLabel(place.bestMonths)}</span>
          )}
        </div>

        {place.notes && (
          <p className="mt-2 max-w-prose text-sm text-text-grey">{place.notes}</p>
        )}
      </div>

      <div className="shrink-0">
        {inCart ? (
          <Button variant="outline" size="sm" onClick={onRemove}>
            Remove
          </Button>
        ) : (
          <Button variant="primary" size="sm" onClick={onAdd}>
            Add to trip
          </Button>
        )}
      </div>
    </div>
  );
}
