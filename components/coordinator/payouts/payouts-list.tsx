import { PayoutRecord, formatINR } from "@/lib/coordinator-payouts-mock";
import { PayoutStatusBadge } from "@/components/coordinator/payouts/payout-status-badge";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/** A real `<table>` on desktop, stacked cards on mobile/tablet — same
 *  dual-rendering split already established by
 *  components/operator/bookings-list.tsx, reused here rather than
 *  inventing a second responsive-table pattern in the same app. */
export function PayoutsList({ payouts }: { payouts: PayoutRecord[] }) {
  return (
    <>
      <div className="hidden rounded-2xl border border-navy/10 bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left">
            <thead className="border-b border-navy/10 bg-navy/[0.02]">
              <tr>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Trip</th>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Completed On</th>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Payable Days</th>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Daily Rate</th>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Total Amount</th>
                <th className="px-5 py-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {payouts.map((payout) => (
                <tr key={payout.id}>
                  <td className="px-5 py-4">
                    <p className="font-body text-sm font-semibold text-navy">{payout.tripTitle}</p>
                    <p className="mt-0.5 font-body text-xs text-text-grey">{payout.destination}</p>
                  </td>
                  <td className="px-5 py-4 font-body text-sm text-navy">{formatDate(payout.completedDate)}</td>
                  <td className="px-5 py-4 font-body text-sm text-navy">{payout.payableDays}</td>
                  <td className="px-5 py-4 font-body text-sm text-navy">{formatINR(payout.dailyRate)}/day</td>
                  <td className="px-5 py-4 font-body text-sm font-semibold text-navy">{formatINR(payout.totalAmount)}</td>
                  <td className="px-5 py-4">
                    <PayoutStatusBadge status={payout.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-col gap-4 md:hidden">
        {payouts.map((payout) => (
          <div key={payout.id} className="rounded-2xl border border-navy/10 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-body text-sm font-semibold text-navy">{payout.tripTitle}</p>
                <p className="mt-0.5 truncate font-body text-xs text-text-grey">{payout.destination}</p>
              </div>
              <PayoutStatusBadge status={payout.status} />
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-navy/10 pt-3">
              <div>
                <dt className="font-body text-[11px] font-semibold uppercase tracking-wide text-text-grey">Completed On</dt>
                <dd className="font-body text-sm text-navy">{formatDate(payout.completedDate)}</dd>
              </div>
              <div>
                <dt className="font-body text-[11px] font-semibold uppercase tracking-wide text-text-grey">Payable Days</dt>
                <dd className="font-body text-sm text-navy">{payout.payableDays}</dd>
              </div>
              <div>
                <dt className="font-body text-[11px] font-semibold uppercase tracking-wide text-text-grey">Daily Rate</dt>
                <dd className="font-body text-sm text-navy">{formatINR(payout.dailyRate)}/day</dd>
              </div>
              <div>
                <dt className="font-body text-[11px] font-semibold uppercase tracking-wide text-text-grey">Total Amount</dt>
                <dd className="font-body text-sm font-semibold text-navy">{formatINR(payout.totalAmount)}</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
    </>
  );
}
