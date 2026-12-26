import { FACILITATION_CHARGE_PERCENT, facilitationCharge } from "@/lib/trip-operations";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

/** The part of the backend's cost snapshot shown here. Payments use its
 *  `totalAmount`. The API still calls the facilitation charge a platform fee. */
export interface BackendCost {
  subtotal?: number;
  bufferAmount?: number;
  platformFee?: number;
  platformFeePercent?: number;
  totalAmount?: number;
}

/** Services, facilitation charge and total of a submitted trip. A trip sent
 *  back for changes has no snapshot; its total comes from its services. */
export function TripTotal({ servicesTotal, cost }: { servicesTotal: number; cost?: BackendCost | null }) {
  const saved = cost?.totalAmount !== undefined && cost.platformFee !== undefined ? cost : null;
  const services = saved?.subtotal ?? servicesTotal;
  const charge = saved?.platformFee ?? facilitationCharge(services);
  const rows: [string, number][] = [
    ["Services", services],
    ...(saved?.bufferAmount ? ([["Contingency", saved.bufferAmount]] as [string, number][]) : []),
    [`Facilitation charge (${saved?.platformFeePercent ?? FACILITATION_CHARGE_PERCENT}%)`, charge],
  ];
  return (
    <dl className="flex flex-col gap-2 rounded-xl bg-navy/[0.03] p-4 font-body text-sm" data-testid="trip-total">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-3">
          <dt className="text-text-grey">{label}</dt>
          <dd className="text-navy">{inr(value)}</dd>
        </div>
      ))}
      <div className="flex items-center justify-between gap-3 border-t border-navy/10 pt-2">
        <dt className="font-semibold text-navy">Total</dt>
        <dd className="font-heading text-xl font-bold text-navy">{inr(saved?.totalAmount ?? services + charge)}</dd>
      </div>
    </dl>
  );
}
