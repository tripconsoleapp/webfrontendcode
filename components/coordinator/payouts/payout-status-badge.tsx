import { PayoutStatus, PAYOUT_STATUS_LABEL, PAYOUT_STATUS_BADGE_CLASS } from "@/lib/coordinator-payouts-mock";

export function PayoutStatusBadge({ status }: { status: PayoutStatus }) {
  return (
    <span className={`inline-flex w-fit shrink-0 items-center rounded-full px-2.5 py-1 font-body text-xs font-semibold ${PAYOUT_STATUS_BADGE_CLASS[status]}`}>
      {PAYOUT_STATUS_LABEL[status]}
    </span>
  );
}
