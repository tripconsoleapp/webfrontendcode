import { VerificationProgress } from "@/lib/operator-verification-mock";

/** Every number here comes straight from `progress` (itself computed live
 *  from actual document records by lib/operator-verification-mock.ts#getVerificationProgress)
 *  — nothing in this component is hardcoded. */
export function VerificationProgressCard({ progress }: { progress: VerificationProgress }) {
  const stats = [
    { label: "Required Documents", value: progress.total },
    { label: "Approved", value: progress.approved },
    { label: "Pending Review", value: progress.pending },
    { label: "Rejected", value: progress.rejected },
    { label: "Remaining", value: progress.remaining },
  ];

  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-6">
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-lg font-semibold text-navy">Verification Progress</h3>
        <span className="font-heading text-lg font-bold text-navy">{progress.percent}%</span>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-navy/10">
        <div className="h-full rounded-full bg-orange transition-[width]" style={{ width: `${progress.percent}%` }} />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-5">
        {stats.map((stat) => (
          <div key={stat.label}>
            <p className="font-heading text-xl font-bold text-navy">{stat.value}</p>
            <p className="mt-0.5 font-body text-xs text-text-grey">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
