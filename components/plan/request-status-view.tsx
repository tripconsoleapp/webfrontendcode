"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { useTripRequestApi } from "@/lib/plan/api-mock";
import type { RequestItem, RequestItemKind, RequestStatus, TripRequest } from "@/lib/plan/api";
import { formatRupees } from "@/lib/plan/estimate";
import { cn } from "@/lib/cn";

const POLL_MS = 2000;

const STEPS: { status: RequestStatus; label: string }[] = [
  { status: "submitted", label: "Submitted" },
  { status: "awaiting_partners", label: "Awaiting partners" },
  { status: "ready_to_pay", label: "Ready to pay" },
  { status: "advance_paid", label: "Advance paid" },
  { status: "confirmed", label: "Confirmed" },
];

function stepIndexFor(status: RequestStatus): number {
  if (status === "expired") return 2; // it was "ready_to_pay" when the window ran out
  const idx = STEPS.findIndex((s) => s.status === status);
  return idx === -1 ? 0 : idx;
}

const KIND_LABEL: Record<RequestItemKind, string> = {
  stay: "Stay",
  vehicle: "Vehicle",
  meals: "Meals",
  activity: "Activity",
};

function chooseAnotherHref(kind: RequestItemKind): string {
  if (kind === "stay") return "/plan/services#stay";
  if (kind === "vehicle") return "/plan/services#vehicle";
  return "/plan/services#food";
}

function ItemRow({ item }: { item: RequestItem }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 py-3 last:border-b-0">
      <div>
        <p className="text-sm font-medium text-navy">{item.label}</p>
        <p className="text-xs text-text-grey">
          {KIND_LABEL[item.kind]} · {formatRupees(item.amount)}
          {item.note && ` · ${item.note}`}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Badge
          variant={item.status === "confirmed" ? "mint" : item.status === "declined" ? "orange" : "navy-outline"}
          className="normal-case tracking-normal"
        >
          {item.status === "confirmed" ? "Confirmed" : item.status === "declined" ? "Declined" : "Pending"}
        </Badge>
        {item.status === "declined" && (
          <Link href={chooseAnotherHref(item.kind)} className="text-sm text-navy underline underline-offset-2">
            Choose another
          </Link>
        )}
      </div>
    </div>
  );
}

function formatCountdown(msRemaining: number): string {
  if (msRemaining <= 0) return "0h 0m";
  const totalMinutes = Math.floor(msRemaining / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

export function RequestStatusView({ requestId }: { requestId: string }) {
  const api = useTripRequestApi();
  const router = useRouter();
  const [request, setRequest] = useState<TripRequest | null | undefined>(undefined);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    function poll() {
      api.getRequest(requestId).then((r) => {
        if (!cancelled) {
          setRequest(r);
          setNow(Date.now());
        }
      });
    }
    poll();
    const interval = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [api, requestId]);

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
        <Link href="/plan/requests" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
          <ArrowLeft size={15} />
          Your requests
        </Link>
        <h1 className="mt-4 text-2xl font-semibold text-navy">Request not found</h1>
        <p className="mt-2 text-base text-text-grey">This request doesn&apos;t exist in this browser.</p>
      </main>
    );
  }

  const currentIndex = stepIndexFor(request.status);
  const total = request.items.reduce((sum, i) => sum + i.amount, 0);
  const msRemaining = request.advanceDueAt && now !== null ? new Date(request.advanceDueAt).getTime() - now : 0;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link href="/plan/requests" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
        <ArrowLeft size={15} />
        Your requests
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold text-navy">Request status</h1>
        <Badge variant="orange" className="normal-case tracking-normal">Estimate</Badge>
      </div>
      <p className="mt-1 text-sm text-text-grey tabular-nums">Sent {new Date(request.createdAt).toLocaleDateString("en-IN")}</p>

      {request.status === "expired" && (
        <div className="mt-6 rounded-xl bg-destructive/10 px-4 py-3">
          <p className="text-sm text-navy">
            The advance wasn&apos;t paid within the 12-hour window, so this request has expired. Contact Trip.Console to
            start a new one.
          </p>
        </div>
      )}

      <div className="mt-8 flex flex-col">
        {STEPS.map((step, i) => {
          const done = request.status !== "expired" && i <= currentIndex;
          const isCurrent = request.status !== "expired" && i === currentIndex;
          return (
            <div key={step.status} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2",
                    done ? "border-navy bg-navy text-white" : "border-navy/20 bg-white text-navy/30"
                  )}
                >
                  {done && <Check size={13} />}
                </div>
                {i < STEPS.length - 1 && <div className={cn("w-0.5 flex-1", done ? "bg-navy" : "bg-navy/15")} style={{ minHeight: 24 }} />}
              </div>
              <p className={cn("pb-6 text-sm", isCurrent ? "font-semibold text-navy" : done ? "text-navy" : "text-text-grey")}>
                {step.label}
              </p>
            </div>
          );
        })}
      </div>

      <h2 className="text-sm font-semibold uppercase tracking-wide text-text-grey">Items</h2>
      <div className="mt-2 flex flex-col">
        {request.items.map((item) => (
          <ItemRow key={item.id} item={item} />
        ))}
      </div>
      <p className="mt-3 flex items-baseline justify-between text-sm font-medium text-navy">
        <span>Total</span>
        <span className="tabular-nums">{formatRupees(total)}</span>
      </p>

      {request.status === "ready_to_pay" && (
        <div className="mt-8 rounded-xl border border-navy/10 px-4 py-4">
          <p className="text-sm font-semibold uppercase tracking-wide text-text-grey">Advance due</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-navy">{formatRupees(request.advanceAmount)}</p>
          <p className="mt-1 text-sm tabular-nums text-orange">{formatCountdown(msRemaining)} left to pay</p>
          <button
            type="button"
            onClick={() => router.push(`/plan/requests/${requestId}/pay`)}
            className={buttonVariants({ variant: "primary", className: "mt-4 w-full" })}
          >
            Pay advance
          </button>
        </div>
      )}

      {request.status === "advance_paid" && (
        <div className="mt-8 rounded-xl bg-mint/20 px-4 py-4">
          <p className="text-sm text-navy">Payment received — confirming your booking…</p>
        </div>
      )}

      {request.status === "confirmed" && (
        <div className="mt-8 rounded-xl bg-mint/20 px-4 py-4">
          <p className="text-sm text-navy">Your trip is confirmed.</p>
          <Link href={`/plan/requests/${requestId}/manage`} className="mt-2 inline-block text-sm text-navy underline underline-offset-2">
            Manage this booking
          </Link>
        </div>
      )}
    </main>
  );
}
