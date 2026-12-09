import Link from "next/link";
import { ArrowUpRight, LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

interface HeroMetricProps {
  icon: LucideIcon;
  label: string;
  value: number;
  context: string;
  href: string;
  className?: string;
}

/** Phase 2 (Operator Business Console redesign) — the single, prominent
 *  "most important business indicator" tile that replaces one slot of the
 *  old 4-equal-card row. Deliberately larger and more visually dominant
 *  than MiniStat, so the dashboard has a clear focal point instead of four
 *  interchangeable boxes. */
export function HeroMetric({ icon: Icon, label, value, context, href, className }: HeroMetricProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col justify-between rounded-2xl border border-navy/10 bg-navy p-6 text-white transition-colors hover:bg-navy/95",
        className
      )}
      style={{ boxShadow: "var(--tc-shadow-raised)" }}
    >
      <div className="flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
          <Icon size={18} />
        </span>
        <ArrowUpRight size={16} className="text-white/50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>
      <div className="mt-6">
        <p className="font-body text-xs font-semibold uppercase tracking-wide text-white/60">{label}</p>
        <p className="mt-1 font-heading text-4xl font-bold">{value}</p>
        <p className="mt-1.5 font-body text-sm text-white/70">{context}</p>
      </div>
    </Link>
  );
}
