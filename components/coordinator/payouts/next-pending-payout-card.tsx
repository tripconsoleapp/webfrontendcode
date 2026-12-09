import Link from "next/link";
import { CheckCircle2, Clock3, Wallet } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PayoutRecord, formatINR } from "@/lib/coordinator-payouts-mock";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/**
 * Phase 5 (Field Ops redesign) — the payout ledger's own hero: whichever
 * pending-confirmation payout has been waiting longest (oldest
 * `completedDate` first), so "what needs admin confirmation next" is the
 * first thing a Coordinator sees. Purely a display choice over the same
 * `payouts` array the page already reads — no new record, calculation, or
 * mutation happens here; confirming a payout remains exclusively the
 * `?adminSim=1`-gated panel's job.
 */
export function NextPendingPayoutCard({ payouts }: { payouts: PayoutRecord[] }) {
  const pending = payouts
    .filter((p) => p.status === "pending_confirmation")
    .sort((a, b) => a.completedDate.localeCompare(b.completedDate));
  const next = pending[0];

  if (payouts.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-white px-6 py-14 text-center" style={{ boxShadow: "var(--tc-shadow-card)" }}>
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
          <Wallet size={24} />
        </span>
        <h3 className="font-heading text-lg font-semibold text-navy">No payouts yet</h3>
        <p className="max-w-sm font-body text-sm text-text-grey">Complete a trip from My Trips and its payout will be generated automatically.</p>
        <Link href="/coordinator/trips" className={buttonVariants({ variant: "accent", className: "mt-1" })}>
          Go to My Trips
        </Link>
      </div>
    );
  }

  if (!next) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-mint/50 bg-mint/15 px-6 py-5" style={{ boxShadow: "var(--tc-shadow-card)" }}>
        <CheckCircle2 size={22} className="shrink-0 text-navy" />
        <p className="font-body text-sm font-medium text-navy">All payouts confirmed — nothing is pending right now.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-orange/20 bg-orange/[0.04]" style={{ boxShadow: "var(--tc-shadow-raised)" }}>
      <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="flex items-center gap-1.5 font-body text-xs font-semibold uppercase tracking-wide text-orange">
            <Clock3 size={13} /> Next Pending Payout
          </p>
          <h3 className="mt-1 font-heading text-xl font-bold text-navy">{next.tripTitle}</h3>
          <p className="mt-0.5 font-body text-sm text-text-grey">
            {next.destination} &middot; Completed {formatDate(next.completedDate)}
          </p>
        </div>
        <div className="text-left sm:text-right">
          <p className="font-heading text-3xl font-bold text-navy">{formatINR(next.totalAmount)}</p>
          <p className="mt-0.5 font-body text-xs text-text-grey">
            {next.payableDays} day{next.payableDays === 1 ? "" : "s"} &times; {formatINR(next.dailyRate)}/day
          </p>
        </div>
      </div>
      <div className="border-t border-orange/15 bg-white px-6 py-3">
        <p className="font-body text-xs text-text-grey">Awaiting TripConsole admin confirmation — no action is needed from you.</p>
      </div>
    </div>
  );
}
