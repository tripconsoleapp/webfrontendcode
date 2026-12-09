import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export interface VerificationLadderStep {
  key: string;
  label: string;
  description: string;
}

interface VerificationLadderProps {
  steps: VerificationLadderStep[];
  currentIndex: number;
  variant: "operator" | "field";
  className?: string;
}

/**
 * Phase 1 shared component (Operator & Field Coordinator Portal Redesign
 * Plan, section 6) — a tier ladder that shows verification progression at
 * a glance, replacing a flat "current status" card with a horizontal
 * (desktop) / vertical (mobile) stepper.
 *
 * Purely presentational: callers derive `steps`/`currentIndex` from their
 * own existing verification data (OperatorFormalVerificationLevel /
 * CoordinatorVerificationStatus) — this component reads, stores, and
 * mutates nothing itself, so every existing verification status, record,
 * and admin-simulation flow is untouched.
 */
export function VerificationLadder({ steps, currentIndex, variant, className }: VerificationLadderProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-6",
        variant === "operator" ? "border-navy/10 bg-white" : "border-orange/15 bg-white",
        className
      )}
      style={{ boxShadow: "var(--tc-shadow-card)" }}
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:gap-2">
        {steps.map((step, index) => {
          const isDone = index < currentIndex;
          const isCurrent = index === currentIndex;
          const isFuture = index > currentIndex;
          const isLast = index === steps.length - 1;

          return (
            <div key={step.key} className="grid grid-cols-[2.25rem_1fr] gap-x-3 sm:flex sm:flex-1 sm:flex-col sm:gap-x-0">
              <div className="flex flex-col items-center sm:w-full sm:flex-row">
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-body text-sm font-semibold transition-colors",
                    isDone && "bg-mint text-navy",
                    isCurrent && (variant === "operator" ? "bg-navy text-white" : "bg-orange text-white"),
                    isFuture && "bg-navy/10 text-navy/40"
                  )}
                >
                  {isDone ? <Check size={16} /> : index + 1}
                </span>
                {!isLast && (
                  <span
                    className={cn(
                      "my-1 min-h-[2rem] w-0.5 flex-1 sm:ml-2 sm:my-0 sm:h-0.5 sm:min-h-0 sm:w-auto",
                      isDone ? "bg-mint" : "bg-navy/10"
                    )}
                  />
                )}
              </div>
              <div className={cn("pb-6 sm:mt-3 sm:pb-0", isLast && "pb-0")}>
                <p className={cn("font-heading text-sm font-semibold", isFuture ? "text-navy/40" : "text-navy")}>{step.label}</p>
                <p className={cn("mt-0.5 font-body text-xs", isFuture ? "text-text-grey/70" : "text-text-grey")}>{step.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
