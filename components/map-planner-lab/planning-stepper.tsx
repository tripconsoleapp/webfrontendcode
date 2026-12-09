"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export type PlanningStage = "start" | "destinations" | "route" | "days" | "review";

const STAGES: { key: PlanningStage; label: string }[] = [
  { key: "start", label: "Starting Point" },
  { key: "destinations", label: "Destinations" },
  { key: "route", label: "Arrange Route" },
  { key: "days", label: "Plan Your Days" },
  { key: "review", label: "Review Trip" },
];

interface PlanningStepperProps {
  current: PlanningStage;
  completed: Record<PlanningStage, boolean>;
  onSelect: (stage: PlanningStage) => void;
}

/** Map Planner Lab Phase 4 — a progress indicator, not a wizard: every
 *  stage is always clickable, in either direction, regardless of what's
 *  "completed" — the Organizer is never locked into finishing one stage
 *  before touching another. `completed`/`current` are both derived from
 *  the actual planning state by the caller, never stored separately, so
 *  this can't drift out of sync with what's really on the map. */
export function PlanningStepper({ current, completed, onSelect }: PlanningStepperProps) {
  return (
    <div className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Planning progress">
      {STAGES.map((stage, i) => {
        const isCurrent = stage.key === current;
        const isDone = completed[stage.key];
        return (
          <button
            key={stage.key}
            type="button"
            role="tab"
            aria-selected={isCurrent}
            onClick={() => onSelect(stage.key)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 font-body text-xs font-semibold transition-colors",
              isCurrent
                ? "border-orange bg-orange text-white"
                : isDone
                  ? "border-mint/50 bg-mint/15 text-navy hover:border-mint"
                  : "border-navy/15 text-navy/50 hover:bg-navy/5"
            )}
          >
            <span
              className={cn(
                "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
                isCurrent ? "bg-white text-orange" : isDone ? "bg-mint text-navy" : "bg-navy/10 text-navy/50"
              )}
            >
              {isDone && !isCurrent ? <Check size={10} /> : i + 1}
            </span>
            {stage.label}
          </button>
        );
      })}
    </div>
  );
}
