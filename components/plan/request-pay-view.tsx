"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTripRequestApi } from "@/lib/plan/api-mock";
import type { TripRequest } from "@/lib/plan/api";
import { formatRupees } from "@/lib/plan/estimate";

function genTestReference(): string {
  return `TEST-${Date.now().toString(36).toUpperCase()}`;
}

export function RequestPayView({ requestId }: { requestId: string }) {
  const api = useTripRequestApi();
  const router = useRouter();
  const [request, setRequest] = useState<TripRequest | null | undefined>(undefined);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.getRequest(requestId).then((r) => {
      if (!cancelled) setRequest(r);
    });
    return () => {
      cancelled = true;
    };
  }, [api, requestId]);

  async function handlePay() {
    if (!request) return;
    setPaying(true);
    // Real integration point: open Razorpay Checkout here with an order
    // created server-side, then call recordAdvancePayment with the
    // gateway's payment id as `reference` once Razorpay's handler fires.
    // Our backend will record this as paymentType: "TRIP_ADVANCE" — the
    // other two types it supports are "BOOKING" (a single-service booking,
    // e.g. the existing /book/* flows) and "TRIP_FULL" (paying the full
    // remaining balance instead of just the advance).
    const reference = genTestReference();
    await api.recordAdvancePayment(requestId, request.advanceAmount, reference);
    router.push(`/plan/requests/${requestId}`);
  }

  if (request === undefined) {
    return (
      <main className="mx-auto max-w-md px-4 py-8 sm:px-6">
        <p className="text-sm text-text-grey">Loading…</p>
      </main>
    );
  }

  if (request === null) {
    return (
      <main className="mx-auto max-w-md px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold text-navy">Request not found</h1>
      </main>
    );
  }

  if (request.status !== "ready_to_pay") {
    return (
      <main className="mx-auto max-w-md px-4 py-8 sm:px-6">
        <Link href={`/plan/requests/${requestId}`} className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
          <ArrowLeft size={15} />
          Back to request
        </Link>
        <h1 className="mt-4 text-2xl font-semibold text-navy">Nothing to pay right now</h1>
        <p className="mt-2 text-base text-text-grey">
          {request.status === "advance_paid" || request.status === "confirmed"
            ? "The advance for this request has already been paid."
            : request.status === "expired"
              ? "The payment window for this request has closed."
              : request.status === "cancelled"
                ? "This request was cancelled."
                : "This request isn't ready to pay yet — it's still waiting on partners."}
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:px-6">
      <Link href={`/plan/requests/${requestId}`} className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
        <ArrowLeft size={15} />
        Back to request
      </Link>

      <h1 className="mt-4 text-2xl font-semibold text-navy">Pay advance</h1>

      <div className="mt-2">
        <Badge variant="orange" className="normal-case tracking-normal">Test mode: Razorpay will be connected here</Badge>
      </div>

      <div className="mt-6 rounded-xl border border-navy/10 px-4 py-4">
        <p className="text-sm font-semibold uppercase tracking-wide text-text-grey">Amount due now</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-navy">{formatRupees(request.advanceAmount)}</p>
        <p className="mt-1 text-sm text-text-grey">30% advance to confirm your booking.</p>
      </div>

      <p className="mt-6 text-sm text-text-grey">No card details are collected here — this is a test-mode stand-in only.</p>

      <Button variant="primary" disabled={paying} onClick={handlePay} className="mt-6 w-full">
        {paying ? "Processing test payment…" : "Complete test payment"}
      </Button>
    </main>
  );
}
