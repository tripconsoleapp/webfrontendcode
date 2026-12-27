"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CounterInput } from "@/components/ui/counter-input";
import { scaleGroup, useTripRequestApi } from "@/lib/plan/api-mock";
import type { RequestItem, TripRequest } from "@/lib/plan/api";
import { computeEstimate, formatRupees } from "@/lib/plan/estimate";
import { getEffectiveItinerary } from "@/lib/plan/itinerary";

export function RequestManageView({ requestId }: { requestId: string }) {
  const api = useTripRequestApi();
  const [request, setRequest] = useState<TripRequest | null | undefined>(undefined);
  const [candidateTotal, setCandidateTotal] = useState(0);
  const [applying, setApplying] = useState(false);
  const [cancellingItem, setCancellingItem] = useState<RequestItem | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.getRequest(requestId).then((r) => {
      if (!cancelled && r) {
        setRequest(r);
        setCandidateTotal(r.draftSnapshot.group.total);
      } else if (!cancelled) {
        setRequest(r);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [api, requestId]);

  const currentTotal = useMemo(() => (request ? request.items.reduce((sum, i) => sum + i.amount, 0) : 0), [request]);

  const previewTotal = useMemo(() => {
    if (!request) return null;
    if (candidateTotal === request.draftSnapshot.group.total) return null;
    const previewDraft = { ...request.draftSnapshot, group: scaleGroup(request.draftSnapshot.group, candidateTotal) };
    const previewItinerary = getEffectiveItinerary(previewDraft);
    if (!previewItinerary) return null;
    return computeEstimate(previewDraft, previewItinerary).subtotal;
  }, [request, candidateTotal]);

  async function applyGroupSize() {
    if (!request) return;
    setApplying(true);
    const updated = await api.changeGroupSize(requestId, candidateTotal);
    setRequest(updated);
    setApplying(false);
  }

  async function confirmCancel() {
    if (!request || !cancellingItem) return;
    setCancelling(true);
    const updated = await api.cancelItem(requestId, cancellingItem.id);
    setRequest(updated);
    setCancelling(false);
    setCancellingItem(null);
  }

  if (request === undefined) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <p className="text-sm text-text-grey">Loading…</p>
      </main>
    );
  }

  if (request === null) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold text-navy">Request not found</h1>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link href={`/plan/requests/${requestId}`} className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
        <ArrowLeft size={15} />
        Back to request
      </Link>

      <h1 className="mt-4 text-2xl font-semibold text-navy">Manage booking</h1>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-text-grey">Group size</h2>
        <div className="mt-3 rounded-xl border border-navy/10 px-4 py-4">
          <CounterInput
            label="Total travellers"
            value={candidateTotal}
            min={1}
            onChange={setCandidateTotal}
          />
          {previewTotal !== null && (
            <div className="mt-4 border-t border-navy/10 pt-3">
              <p className="flex items-baseline justify-between text-sm text-text-grey">
                <span>Current total</span>
                <span className="tabular-nums">{formatRupees(currentTotal)}</span>
              </p>
              <p className="mt-1 flex items-baseline justify-between text-sm font-semibold text-navy">
                <span>New estimated total</span>
                <span className="tabular-nums">{formatRupees(previewTotal)}</span>
              </p>
              <p className="mt-1 text-sm tabular-nums text-orange">
                {previewTotal >= currentTotal ? "+" : ""}
                {formatRupees(previewTotal - currentTotal)} difference
              </p>
              <Button variant="primary" disabled={applying} onClick={applyGroupSize} className="mt-3 w-full">
                {applying ? "Applying…" : "Apply new group size"}
              </Button>
            </div>
          )}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-text-grey">Items</h2>
        <div className="mt-2 flex flex-col">
          {request.items.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 py-3 last:border-b-0">
              <div>
                <p className="text-sm font-medium text-navy">{item.label}</p>
                <p className="text-xs tabular-nums text-text-grey">{formatRupees(item.amount)}</p>
              </div>
              <button
                type="button"
                onClick={() => setCancellingItem(item)}
                className="text-sm text-navy underline underline-offset-2"
              >
                Cancel
              </button>
            </div>
          ))}
          {request.items.length === 0 && <p className="py-3 text-sm text-text-grey">No items left on this booking.</p>}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-text-grey">Passenger roster</h2>
        <div className="mt-3 rounded-xl border border-navy/10 px-4 py-4">
          <p
            className="cursor-not-allowed text-sm text-navy/40"
            title="Needs a confirmed Trip.Console booking id from the main trip system — not yet linked to /plan requests"
          >
            Passenger roster (not available for this request yet)
          </p>
        </div>
      </section>

      {cancellingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/30 px-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-5">
            <h3 className="text-base font-semibold text-navy">Cancel &quot;{cancellingItem.label}&quot;?</h3>
            <p className="mt-2 text-sm text-text-grey">Policy comes from the partner.</p>
            <div className="mt-4 flex justify-end gap-3">
              <button type="button" onClick={() => setCancellingItem(null)} className="text-sm text-text-grey hover:text-navy">
                Keep item
              </button>
              <Button variant="primary" disabled={cancelling} onClick={confirmCancel}>
                {cancelling ? "Cancelling…" : "Cancel item"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
