import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

interface StepProgressProps {
  stepTitles: string[];
  currentIndex: number;
}

/** Phase 3 (Operator Business Console redesign) — the multi-step progress
 *  indicator the Add Listing brief calls for: current step number + title,
 *  plus a navy/orange/mint segmented track (Operator identity). Purely
 *  presentational — the host form owns `currentIndex` and the step list. */
export function StepProgress({ stepTitles, currentIndex }: StepProgressProps) {
  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-5" style={{ boxShadow: "var(--tc-shadow-card)" }}>
      <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
        Step {currentIndex + 1} of {stepTitles.length}
      </p>
      <h2 className="mt-1 font-heading text-xl font-bold text-navy">{stepTitles[currentIndex]}</h2>

      <div className="mt-4 flex items-center gap-1.5">
        {stepTitles.map((title, index) => {
          const done = index < currentIndex;
          const current = index === currentIndex;
          return (
            <div key={title} className="flex flex-1 items-center gap-1.5" title={title}>
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-body text-[11px] font-semibold transition-colors",
                  done && "bg-mint text-navy",
                  current && "bg-orange text-white",
                  !done && !current && "bg-navy/10 text-navy/40"
                )}
              >
                {done ? <Check size={12} /> : index + 1}
              </span>
              {index < stepTitles.length - 1 && <span className={cn("h-0.5 flex-1", done ? "bg-mint" : "bg-navy/10")} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
