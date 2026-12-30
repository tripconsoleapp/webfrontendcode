"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTripRequestApi } from "@/lib/plan/api-mock";
import { computeEstimate, formatRupees } from "@/lib/plan/estimate";
import { plural } from "@/lib/plan/format";
import { getEffectiveItinerary } from "@/lib/plan/itinerary";
import { getSafetyChecklistItems } from "@/lib/plan/safety-checklist";
import { useTripDraft } from "@/lib/plan/trip-draft";

export function RequestView() {
  const { draft, isHydrated } = useTripDraft();
  const router = useRouter();
  const api = useTripRequestApi();
  const itinerary = useMemo(() => getEffectiveItinerary(draft), [draft]);
  const checklistItems = useMemo(() => getSafetyChecklistItems(draft.tripType), [draft.tripType]);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allChecked = checklistItems.every((item) => checked[item.id]);

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      const request = await api.submitRequest(draft);
      router.push(`/plan/requests/${request.id}`);
    } catch {
      setError("Couldn't send the request — try again.");
      setSubmitting(false);
    }
  }

  if (!isHydrated) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <div className="h-7 w-64 animate-pulse rounded bg-navy/10" />
        <div className="mt-8 flex flex-col gap-3">
          <div className="h-24 animate-pulse rounded-xl bg-navy/5" />
          <div className="h-24 animate-pulse rounded-xl bg-navy/5" />
        </div>
      </main>
    );
  }

  if (!itinerary) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <Link href="/plan/estimate" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
          <ArrowLeft size={15} />
          Back to estimate
        </Link>
        <h1 className="mt-4 text-2xl font-semibold text-navy">Send request to Trip.Console</h1>
        <p className="mt-4 text-base text-text-grey">There&apos;s nothing to send yet — go back and plan a trip first.</p>
      </main>
    );
  }

  const estimate = computeEstimate(draft, itinerary);

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link href="/plan/estimate" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
        <ArrowLeft size={15} />
        Back to estimate
      </Link>

      <h1 className="mt-4 text-2xl font-semibold text-navy">Send request to Trip.Console</h1>
      <p className="mt-2 max-w-prose text-base text-text-grey">
        A Trip.Console organiser will review this plan and come back with confirmed pricing.
      </p>

      <div className="mt-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-text-grey">Before you send this</p>
        <div className="mt-3 flex flex-col gap-2.5">
          {checklistItems.map((item) => (
            <label key={item.id} className="flex items-start gap-2.5 text-sm text-navy">
              <input
                type="checkbox"
                checked={checked[item.id] ?? false}
                onChange={(e) => setChecked((prev) => ({ ...prev, [item.id]: e.target.checked }))}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-navy/30 text-navy focus:ring-navy/30"
              />
              {item.label}
            </label>
          ))}
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-navy/10 px-4 py-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold uppercase tracking-wide text-text-grey">Summary</span>
          <Badge variant="orange" className="normal-case tracking-normal">Estimate</Badge>
        </div>
        <p className="mt-2 text-sm text-navy tabular-nums">
          {plural(draft.cart.length, "place")} · {plural(itinerary.days.length, "day")} ·{" "}
          {plural(draft.group.total, "traveller")}
        </p>
        {estimate.groupTotal > 0 && (
          <p className="mt-1 text-sm tabular-nums text-text-grey">
            {formatRupees(estimate.perHeadLow)} – {formatRupees(estimate.perHeadHigh)} per head
          </p>
        )}
      </div>

      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

      <Button
        variant="primary"
        disabled={!allChecked || submitting}
        onClick={handleSubmit}
        className="mt-8 w-full"
        title={allChecked ? undefined : "Tick every item above to send the request"}
      >
        {submitting ? "Sending…" : "Send request"}
      </Button>
    </main>
  );
}
