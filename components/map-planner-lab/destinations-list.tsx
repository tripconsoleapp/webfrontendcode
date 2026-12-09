"use client";

import { KeyboardEvent } from "react";
import { ArrowDown, ArrowUp, MapPin, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { PlannerStop } from "./types";
import { DestinationAvailabilityBadge } from "./destination-availability-badge";

interface DestinationsListProps {
  destinations: PlannerStop[];
  onReorder: (nextOrder: PlannerStop[]) => void;
  onRemove: (id: string) => void;
  /** Phase 2: clicking a row highlights that stop (and its route
   *  segment) on the map — "make selected destinations visually
   *  distinct." */
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}

/** Map Planner Lab prototype — the selected-destinations panel. Reorder
 *  uses simple up/down buttons rather than drag-and-drop: no new
 *  drag-and-drop dependency is introduced for an isolated prototype, and
 *  up/down is fully keyboard- and touch-reachable on its own. Whenever
 *  the order changes, the caller recomputes both the numbered markers
 *  and the route — this component only ever reports the new order. */
export function DestinationsList({ destinations, onReorder, onRemove, selectedId, onSelect }: DestinationsListProps) {
  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= destinations.length) return;
    const next = destinations.slice();
    [next[index], next[target]] = [next[target], next[index]];
    onReorder(next);
  }

  function handleRowKeyDown(e: KeyboardEvent<HTMLDivElement>, id: string) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect?.(id);
    }
  }

  if (destinations.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-navy/20 px-4 py-8 text-center">
        <MapPin size={20} className="text-navy/30" />
        <p className="font-body text-sm text-text-grey">No destinations yet. Search above or tap the map to add one.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {destinations.map((stop, i) => {
        const selected = stop.id === selectedId;
        return (
          <div
            key={stop.id}
            role={onSelect ? "button" : undefined}
            tabIndex={onSelect ? 0 : undefined}
            onClick={() => onSelect?.(stop.id)}
            onKeyDown={onSelect ? (e) => handleRowKeyDown(e, stop.id) : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl border p-3 transition-colors",
              onSelect && "cursor-pointer",
              selected ? "border-mint bg-mint/15" : "border-navy/10 bg-white hover:border-navy/20"
            )}
          >
            <span
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white",
                selected ? "bg-navy" : "bg-orange"
              )}
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-body text-sm font-semibold text-navy">{stop.name}</p>
              <p className="truncate font-body text-xs text-text-grey">{stop.district}</p>
              <div className="mt-1.5" onClick={(e) => e.stopPropagation()}>
                <DestinationAvailabilityBadge destinationName={stop.name} />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  move(i, -1);
                }}
                disabled={i === 0}
                aria-label={`Move ${stop.name} up`}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-navy/50 hover:bg-navy/5 hover:text-navy disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  move(i, 1);
                }}
                disabled={i === destinations.length - 1}
                aria-label={`Move ${stop.name} down`}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-navy/50 hover:bg-navy/5 hover:text-navy disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowDown size={14} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(stop.id);
                }}
                aria-label={`Remove ${stop.name}`}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-destructive/70 hover:bg-destructive-soft hover:text-destructive"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
