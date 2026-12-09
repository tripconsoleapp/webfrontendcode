"use client";

import { cn } from "@/lib/cn";

interface FilterPillOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface FilterPillGroupProps<T extends string> {
  options: FilterPillOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * Phase 2 (Operator Business Console redesign) — a count-annotated pill
 * filter group, replacing the repeated "stat-card row + separate dropdown"
 * pattern on My Listings and Assigned Bookings: the count itself becomes
 * part of the filter control instead of a redundant card shown above it.
 * Purely presentational — callers own the filter state and the counts
 * they pass in.
 */
export function FilterPillGroup<T extends string>({ options, value, onChange, className }: FilterPillGroupProps<T>) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {options.map((option) => {
        const active = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-body text-sm font-medium transition-colors",
              active ? "bg-navy text-white" : "text-navy/70 hover:bg-navy/5"
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span
                className={cn(
                  "inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 py-0.5 font-body text-[11px] font-semibold tabular-nums",
                  active ? "bg-white/20 text-white" : "bg-navy/10 text-navy/70"
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
