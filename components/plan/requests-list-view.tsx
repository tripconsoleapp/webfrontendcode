"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth-context";
import { useTripRequestApi } from "@/lib/plan/api-mock";
import type { RequestStatus, TripRequest } from "@/lib/plan/api";
import { formatRupees } from "@/lib/plan/estimate";
import { plural } from "@/lib/plan/format";

const STATUS_LABEL: Record<RequestStatus, string> = {
  submitted: "Submitted",
  awaiting_partners: "Awaiting partners",
  ready_to_pay: "Ready to pay",
  advance_paid: "Advance paid",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  expired: "Expired",
};

export function RequestsListView() {
  const { user } = useAuth();
  const userId = user?.userId ?? "guest";
  const api = useTripRequestApi();
  const [requests, setRequests] = useState<TripRequest[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.listRequestsForUser(userId).then((r) => {
      if (!cancelled) setRequests(r);
    });
    return () => {
      cancelled = true;
    };
  }, [api, userId]);

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link href="/plan" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
        <ArrowLeft size={15} />
        Plan a trip
      </Link>

      <h1 className="mt-4 text-2xl font-semibold text-navy">Your requests</h1>

      {requests === null && <p className="mt-6 text-sm text-text-grey">Loading…</p>}

      {requests !== null && requests.length === 0 && (
        <p className="mt-6 text-sm text-text-grey">You haven&apos;t sent a request to Trip.Console yet.</p>
      )}

      {requests !== null && requests.length > 0 && (
        <div className="mt-6 flex flex-col">
          {requests.map((request) => {
            const total = request.items.reduce((sum, i) => sum + i.amount, 0);
            return (
              <Link
                key={request.id}
                href={`/plan/requests/${request.id}`}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 py-4 last:border-b-0 hover:bg-navy/[0.02]"
              >
                <div>
                  <p className="text-sm font-medium text-navy">
                    {plural(request.draftSnapshot.group.total, "traveller")} ·{" "}
                    {plural(request.draftSnapshot.cart.length, "place")}
                  </p>
                  <p className="mt-0.5 text-xs text-text-grey tabular-nums">
                    Sent {new Date(request.createdAt).toLocaleDateString("en-IN")} · {formatRupees(total)}
                  </p>
                </div>
                <Badge
                  variant={request.status === "confirmed" ? "mint" : request.status === "expired" || request.status === "cancelled" ? "orange" : "navy-outline"}
                  className="normal-case tracking-normal"
                >
                  {STATUS_LABEL[request.status]}
                </Badge>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
