"use client";

import { cn } from "@/lib/cn";
import { ROUGH_DAYS_CHIPS } from "@/lib/plan/types";

interface RoughDaysChipsProps {
  value: number | null;
  onChange: (value: number | null) => void;
}

export function RoughDaysChips({ value, onChange }: RoughDaysChipsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {ROUGH_DAYS_CHIPS.map((chip) => {
        const selected = chip.value === value;
        return (
          <button
            key={chip.label}
            type="button"
            onClick={() => onChange(chip.value)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              selected
                ? "border-navy bg-navy text-white"
                : "border-navy/20 text-navy hover:bg-navy/5"
            )}
          >
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}
