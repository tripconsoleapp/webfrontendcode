"use client";

import { useCallback } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { adminFetch } from "@/lib/admin/backend-client";
import { useBackendData } from "@/lib/admin/use-backend-data";
import { facilitationChargeLabel } from "@/lib/trip-operations";

interface TripProfitData {
  services: { title: string; serviceType: string; selling: number; b2bCost: number | null; margin: number | null }[];
  margin: number;
  facilitationCharge: number;
  facilitationChargePercent: number;
  profit: number;
  profitPercent: number;
  lowProfitPercent: number;
  lowProfit: boolean;
}

const inr = (n: number) => `${n < 0 ? "−" : ""}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`;

/** What TripConsole earns on a trip (GET /trips/:id/profit). Admins only:
 *  the organizer never sees B2B rates or margins. */
export function TripProfit({ tripId }: { tripId: string }) {
  const load = useCallback(() => adminFetch<TripProfitData>(`/trips/${tripId}/profit`), [tripId]);
  const { data, error } = useBackendData(load, true);
  if (error) return <p className="rounded-xl bg-red-50 p-3 font-body text-sm text-red-700">Couldn&rsquo;t work out the profit: {error}</p>;
  if (!data) {
    return (
      <p className="flex items-center gap-2 font-body text-sm text-text-grey">
        <Loader2 size={15} className="animate-spin" /> Working out the profit…
      </p>
    );
  }
  const hotels = data.services.filter((s) => s.serviceType === "HOTEL");
  const others = data.services.length - hotels.length;
  return (
    <section className="flex flex-col gap-2 rounded-xl border border-navy/10 p-4 font-body text-sm" data-testid="trip-profit">
      <h3 className="font-semibold text-navy">
        Our profit <span className="font-normal text-text-grey">(only admins see this)</span>
      </h3>
      {hotels.map((s, i) => (
        <div key={i} className="flex items-center justify-between gap-3">
          <span className="text-text-grey">
            {s.title}: {s.b2bCost === null ? "B2B rate not set" : `${inr(s.selling)} − B2B ${inr(s.b2bCost)}`}
          </span>
          <span className="shrink-0 text-navy">{s.margin === null ? "—" : inr(s.margin)}</span>
        </div>
      ))}
      <div className="flex items-center justify-between gap-3">
        <span className="text-text-grey">{facilitationChargeLabel(data.facilitationChargePercent)}</span>
        <span className="text-navy">{inr(data.facilitationCharge)}</span>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-navy/10 pt-2">
        <span className="font-semibold text-navy">Profit · {data.profitPercent}% of services</span>
        <span className="font-heading text-lg font-bold text-navy">{inr(data.profit)}</span>
      </div>
      {data.lowProfit && (
        <p className="flex items-start gap-2 text-xs text-amber-800">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          Low profit: below {data.lowProfitPercent}% of the services.
        </p>
      )}
      <p className="text-xs text-text-grey">
        Uses today&rsquo;s B2B rates, before payment gateway fees and tax.
        {others > 0 && " Meals, activities and vehicles have no B2B rate yet, so they count as no margin."}
      </p>
    </section>
  );
}
