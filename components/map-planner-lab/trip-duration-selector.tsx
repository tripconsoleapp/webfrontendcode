"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

const PRESETS = [1, 2, 3, 4, 5];
const MAX_CUSTOM_DAYS = 30;

interface TripDurationSelectorProps {
  value: number | null;
  onChange: (days: number) => void;
}

/**
 * Map Planner Lab Phase 2 — trip-duration setting. `value` is `null`
 * until the Organizer picks something; once set, it can always be
 * changed again (the caller decides what, if anything, needs
 * rearranging in an already-generated itinerary — this component only
 * ever reports the new day count).
 */
export function TripDurationSelector({ value, onChange }: TripDurationSelectorProps) {
  const isPreset = value !== null && PRESETS.includes(value);
  const [customMode, setCustomMode] = useState(value !== null && !isPreset);
  const [customValue, setCustomValue] = useState(value !== null && !isPreset ? String(value) : "");

  function pickPreset(days: number) {
    setCustomMode(false);
    onChange(days);
  }

  function commitCustom(raw: string) {
    const n = parseInt(raw, 10);
    if (Number.isFinite(n) && n >= 1 && n <= MAX_CUSTOM_DAYS) onChange(n);
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {PRESETS.map((d) => (
        <button
          key={d}
          type="button"
          onClick={() => pickPreset(d)}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-lg border font-body text-sm font-semibold transition-colors",
            !customMode && value === d ? "border-orange bg-orange text-white" : "border-navy/15 text-navy/70 hover:bg-navy/5"
          )}
        >
          {d}
        </button>
      ))}
      {!customMode ? (
        <button
          type="button"
          onClick={() => {
            setCustomMode(true);
            setCustomValue(value !== null ? String(value) : "");
          }}
          className={cn(
            "rounded-lg border px-2.5 py-1.5 font-body text-xs font-medium transition-colors",
            customMode ? "border-orange bg-orange text-white" : "border-navy/15 text-navy/70 hover:bg-navy/5"
          )}
        >
          Custom
        </button>
      ) : (
        <input
          type="number"
          min={1}
          max={MAX_CUSTOM_DAYS}
          value={customValue}
          autoFocus
          onChange={(e) => {
            setCustomValue(e.target.value);
            commitCustom(e.target.value);
          }}
          placeholder="Days"
          aria-label="Custom trip duration in days"
          className="h-8 w-16 rounded-lg border border-orange bg-white px-2 font-body text-sm text-navy focus:outline-none"
        />
      )}
    </div>
  );
}
