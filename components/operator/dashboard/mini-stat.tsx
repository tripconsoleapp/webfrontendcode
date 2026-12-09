import Link from "next/link";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

interface MiniStatProps {
  icon: LucideIcon;
  label: string;
  value: number;
  href: string;
  accent?: "navy" | "orange" | "mint";
  className?: string;
}

const ACCENT_CLASS: Record<NonNullable<MiniStatProps["accent"]>, string> = {
  navy: "bg-navy/10 text-navy",
  orange: "bg-orange/10 text-orange",
  mint: "bg-mint/40 text-navy",
};

/** Phase 2 (Operator Business Console redesign) — a supporting stat tile,
 *  visually subordinate to HeroMetric (smaller type, no large colored
 *  surface) so three of these next to one hero reads as "one important
 *  number plus context," not four equal boxes. */
export function MiniStat({ icon: Icon, label, value, href, accent = "navy", className }: MiniStatProps) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-2xl border border-navy/10 bg-white p-4 transition-shadow hover:shadow-[var(--tc-shadow-card-hover)]",
        className
      )}
      style={{ boxShadow: "var(--tc-shadow-card)" }}
    >
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", ACCENT_CLASS[accent])}>
        <Icon size={16} />
      </span>
      <div className="min-w-0">
        <p className="font-heading text-xl font-bold text-navy">{value}</p>
        <p className="truncate font-body text-xs text-text-grey">{label}</p>
      </div>
    </Link>
  );
}
