import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock3, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/cn";

interface PendingAction {
  key: string;
  icon: typeof AlertTriangle;
  message: string;
  href: string;
  cta: string;
}

interface PendingActionsCardProps {
  rejectedCount: number;
  pendingReviewCount: number;
  unverified: boolean;
  departingSoonCount: number;
}

/** Phase 2 (Operator Business Console redesign) — the dashboard's
 *  pending-action area. Every item here is derived from real, existing
 *  data (rejected/pending-review listing counts, the operator's own
 *  formal verification level, and bookings whose real travel date is
 *  within 3 days — the same threshold components/operator/bookings-list.tsx
 *  uses) — nothing here is invented urgency. Shows a positive "all caught
 *  up" state, in the mint identity color, when there is nothing to act on. */
export function PendingActionsCard({ rejectedCount, pendingReviewCount, unverified, departingSoonCount }: PendingActionsCardProps) {
  const actions: PendingAction[] = [];

  if (rejectedCount > 0) {
    actions.push({
      key: "rejected",
      icon: AlertTriangle,
      message: `${rejectedCount} listing${rejectedCount === 1 ? "" : "s"} rejected — review and resubmit`,
      href: "/operator/listings",
      cta: "View listings",
    });
  }
  if (unverified) {
    actions.push({
      key: "verification",
      icon: ShieldAlert,
      message: "Complete business verification so your approved listings can appear in search",
      href: "/operator/verification",
      cta: "Start verification",
    });
  }
  if (departingSoonCount > 0) {
    actions.push({
      key: "departing",
      icon: Clock3,
      message: `${departingSoonCount} booking${departingSoonCount === 1 ? "" : "s"} departing within 3 days`,
      href: "/operator/bookings",
      cta: "View bookings",
    });
  }

  const hasActions = actions.length > 0;

  return (
    <div
      className={cn("rounded-2xl border p-6", hasActions ? "border-orange/20 bg-orange/[0.03]" : "border-mint/40 bg-mint/10")}
      style={{ boxShadow: "var(--tc-shadow-card)" }}
    >
      <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-navy/70">Needs Your Attention</h3>

      {hasActions ? (
        <div className="mt-3 flex flex-col divide-y divide-navy/10">
          {actions.map((action) => (
            <div key={action.key} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <p className="flex items-center gap-2.5 font-body text-sm text-navy">
                <action.icon size={16} className="shrink-0 text-orange" />
                {action.message}
              </p>
              <Link href={action.href} className="shrink-0 font-body text-sm font-semibold text-orange underline underline-offset-2">
                {action.cta}
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 flex items-center gap-2.5 font-body text-sm text-navy">
          <CheckCircle2 size={16} className="shrink-0 text-navy" />
          All caught up — nothing needs your attention right now.
        </p>
      )}
      {pendingReviewCount > 0 && (
        <p className="mt-3 border-t border-navy/10 pt-3 font-body text-xs text-text-grey">
          {pendingReviewCount} listing{pendingReviewCount === 1 ? "" : "s"} awaiting admin review — no action needed from you yet.
        </p>
      )}
    </div>
  );
}
