"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { compressToEncodedURIComponent } from "lz-string";
import { ArrowLeft, Check, Copy, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlanSummaryPrintable } from "@/components/plan/plan-summary-printable";
import { useTripDraft } from "@/lib/plan/trip-draft";

// window.location.origin only exists client-side — read it through
// useSyncExternalStore (no subscription needed, it never changes) rather
// than a useEffect+setState pair, same pattern lib/plan/trip-draft.tsx
// uses for its own browser-only read, and for the same reason: it keeps
// the server/first-paint snapshot (null) and the real client value
// consistent without a synchronous setState-in-effect.
function noopSubscribe() {
  return () => {};
}
function getOrigin() {
  return window.location.origin;
}
function getServerOrigin() {
  return null;
}

export function ShareView() {
  const { draft, isHydrated } = useTripDraft();
  const origin = useSyncExternalStore(noopSubscribe, getOrigin, getServerOrigin);
  const [copied, setCopied] = useState(false);

  const shareUrl = origin
    ? `${origin}/plan/shared?d=${compressToEncodedURIComponent(JSON.stringify(draft))}`
    : null;

  async function handleCopy() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable (permissions, insecure context) — the
      // link text is still selectable by hand.
    }
  }

  if (!isHydrated) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="h-7 w-48 animate-pulse rounded bg-navy/10" />
        <div className="mt-8 h-40 animate-pulse rounded-xl bg-navy/5" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="no-print">
        <Link href="/plan/estimate" className="flex items-center gap-1.5 text-sm text-text-grey hover:text-navy">
          <ArrowLeft size={15} />
          Back to estimate
        </Link>

        <h1 className="mt-4 text-2xl font-semibold text-navy">Share this plan</h1>
        <p className="mt-2 max-w-prose text-base text-text-grey">
          Anyone with this link can view a read-only copy — they can&apos;t edit it.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            readOnly
            value={shareUrl ?? "Preparing link…"}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3 text-sm text-navy"
          />
          <Button variant="outline" onClick={handleCopy} disabled={!shareUrl} className="shrink-0">
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? "Copied" : "Copy link"}
          </Button>
        </div>

        <Button variant="ghost" onClick={() => window.print()} className="mt-3">
          <Printer size={15} />
          Save as PDF
        </Button>

        <p className="mt-8 text-sm font-semibold uppercase tracking-wide text-text-grey">Preview</p>
      </div>

      <div className="mt-4 rounded-xl border border-navy/10 px-4 py-4 sm:px-6">
        <PlanSummaryPrintable draft={draft} />
      </div>

      <style>{`
        @media print {
          .no-print { display: none !important; }
        }
      `}</style>
    </main>
  );
}
