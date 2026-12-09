import { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface ProfileSectionProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  variant?: "operator" | "field";
  className?: string;
  children: ReactNode;
}

/**
 * Phase 1 shared component (Operator & Field Coordinator Portal Redesign
 * Plan, section 6) — a consistently-styled grouped profile section (icon
 * + title + optional description, then content), replacing the ad hoc
 * per-card markup each portal's Profile page previously duplicated.
 *
 * Purely a layout/visual wrapper: every field, value, and edit affordance
 * passed as `children` is unchanged from what each portal already
 * renders — no profile data or persistence logic lives here.
 */
export function ProfileSection({ title, description, icon, variant = "operator", className, children }: ProfileSectionProps) {
  const accentBg = variant === "operator" ? "bg-navy/10 text-navy" : "bg-orange/10 text-orange";
  const contentGap = variant === "operator" ? "gap-3" : "gap-4";

  return (
    <div
      className={cn(
        "rounded-2xl border p-6",
        variant === "operator" ? "border-navy/10 bg-white" : "border-orange/10 bg-white",
        className
      )}
      style={{ boxShadow: "var(--tc-shadow-card)" }}
    >
      <div className="flex items-center gap-2.5">
        {icon && <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", accentBg)}>{icon}</span>}
        <div>
          <h3 className="font-heading text-lg font-semibold text-navy">{title}</h3>
          {description && <p className="font-body text-xs text-text-grey">{description}</p>}
        </div>
      </div>
      <div className={cn("mt-4 flex flex-col", contentGap)}>{children}</div>
    </div>
  );
}
