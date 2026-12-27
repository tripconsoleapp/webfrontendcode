import { ReactNode } from "react";
import Image from "next/image";
import { Moon } from "lucide-react";
import { cn } from "@/lib/cn";
import type { ThemeSuggestion } from "@/lib/trip-themes";

/** One place a theme suggests: why it fits, nights, best time. */
export function ThemePlaceCard({
  suggestion: s,
  rank,
  selected,
  children,
}: {
  suggestion: ThemeSuggestion;
  rank: number;
  selected?: boolean;
  /** The card's action button. */
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm",
        selected ? "border-orange ring-2 ring-orange/20" : "border-navy/10"
      )}
    >
      <div className="relative h-36 w-full bg-navy/10">
        <Image src={s.destination.image} alt={s.destination.name} fill sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 font-body text-[11px] font-semibold uppercase tracking-wide text-navy shadow-sm">
          {rank === 1 ? "Best match" : `#${rank}`}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div>
          <p className="font-heading text-base font-bold text-navy">{s.destination.name}</p>
          <p className="font-body text-xs text-text-grey">{s.destination.district}</p>
        </div>
        <p className="font-body text-sm text-navy">{s.why}</p>
        <p className="flex items-center gap-1 font-body text-xs text-text-grey">
          <Moon size={12} /> Suggested {s.nights} night{s.nights === 1 ? "" : "s"} &middot; Best {s.destination.bestTimeToVisit}
        </p>
        {s.alsoFits.length > 0 && (
          <p className="font-body text-xs text-text-grey">Also good for: {s.alsoFits.map((t) => t.label).join(", ")}</p>
        )}
        {children}
      </div>
    </div>
  );
}
