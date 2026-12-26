"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { listAllRequests, useTripRequestApi } from "@/lib/plan/api-mock";
import type { RequestItem, RequestItemStatus, RequestStatus, TripRequest } from "@/lib/plan/api";
import { formatRupees } from "@/lib/plan/estimate";

const STATUS_LABEL: Record<RequestStatus, string> = {
  submitted: "Submitted",
  awaiting_partners: "Awaiting partners",
  ready_to_pay: "Ready to pay",
  advance_paid: "Advance paid",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  expired: "Expired",
};

function ItemRow({ item, onConfirm }: { item: RequestItem; onConfirm: (status: Extract<RequestItemStatus, "confirmed" | "declined">, note: string) => void }) {
  const [note, setNote] = useState(item.note);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 py-3 last:border-b-0">
      <div className="min-w-0">
        <p className="text-sm font-medium text-navy">{item.label}</p>
        <p className="text-xs tabular-nums text-text-grey">{formatRupees(item.amount)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note (optional)"
          className="w-40 rounded-md border border-navy/15 px-2 py-1 text-xs text-navy placeholder:text-text-grey/60"
        />
        <Badge
          variant={item.status === "confirmed" ? "mint" : item.status === "declined" ? "orange" : "navy-outline"}
          className="normal-case tracking-normal"
        >
          {item.status === "confirmed" ? "Confirmed" : item.status === "declined" ? "Declined" : "Pending"}
        </Badge>
        <button
          type="button"
          onClick={() => onConfirm("confirmed", note)}
          className="rounded-full border border-navy/20 px-3 py-1 text-xs font-medium text-navy hover:bg-navy/5"
        >
          Confirm
        </button>
        <button
          type="button"
          onClick={() => onConfirm("declined", note)}
          className="rounded-full border border-navy/20 px-3 py-1 text-xs font-medium text-navy hover:bg-navy/5"
        >
          Decline
        </button>
      </div>
    </div>
  );
}

export function PartnerDemoRequestsView() {
  const api = useTripRequestApi();
  const [requests, setRequests] = useState<TripRequest[] | null>(null);

  function refresh() {
    listAllRequests().then(setRequests);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleConfirm(requestId: string, itemId: string, status: Extract<RequestItemStatus, "confirmed" | "declined">, note: string) {
    await api.confirmItem(requestId, itemId, status, note);
    refresh();
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold text-navy">Partner demo — requests</h1>
        <Badge variant="orange" className="normal-case tracking-normal">Demo only</Badge>
      </div>
      <p className="mt-2 max-w-prose text-sm text-text-grey">
        Demo only. Real partner confirmation will use the backend. This lists every /plan request stored in this
        browser so the Trip.Console team can confirm or decline items while testing.
      </p>

      {requests === null && <p className="mt-6 text-sm text-text-grey">Loading…</p>}
      {requests !== null && requests.length === 0 && <p className="mt-6 text-sm text-text-grey">No requests in this browser yet.</p>}

      <div className="mt-6 flex flex-col gap-6">
        {requests?.map((request) => (
          <div key={request.id} className="rounded-xl border border-navy/10 px-4 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-navy">
                {request.id} · {request.userId}
              </p>
              <Badge variant="navy-outline" className="normal-case tracking-normal">
                {STATUS_LABEL[request.status]}
              </Badge>
            </div>
            <div className="mt-3">
              {request.items.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  onConfirm={(status, note) => handleConfirm(request.id, item.id, status, note)}
                />
              ))}
              {request.items.length === 0 && <p className="py-2 text-sm text-text-grey">No items.</p>}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
