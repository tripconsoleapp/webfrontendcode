import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { THEME_VISUALS } from "@/lib/plan/images";
import { THEME_LABELS, type Theme } from "@/lib/plan/types";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 focus-visible:ring-offset-2";

interface ThemeTileProps {
  theme: Theme;
  selected: boolean;
  count: number;
  onToggle: () => void;
}

/** A selectable theme tile — bigger and more visual than a plain chip,
 *  used by the "By theme" tab's theme picker. */
export function ThemeTile({ theme, selected, count, onToggle }: ThemeTileProps) {
  const visual = THEME_VISUALS[theme];
  const Icon = visual.icon;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={selected}
      className={cn(
        "flex min-w-[140px] items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-colors",
        selected ? cn(visual.tintBg, "border-navy") : "border-navy/10 bg-white hover:border-navy/30",
        FOCUS_RING
      )}
    >
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", visual.tintBg)}>
        <Icon size={18} className={visual.tintFg} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-body text-sm font-semibold text-navy">{THEME_LABELS[theme]}</span>
        <span className="block font-body text-xs text-text-grey tabular-nums">
          {count} {count === 1 ? "place" : "places"}
        </span>
      </span>
      {selected && (
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy text-white">
          <Check size={12} />
        </span>
      )}
    </button>
  );
}
