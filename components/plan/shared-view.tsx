"use client";

import { useMemo } from "react";
import { decompressFromEncodedURIComponent } from "lz-string";
import { PlanSummaryPrintable } from "@/components/plan/plan-summary-printable";
import { EMPTY_DRAFT, EMPTY_GROUP, EMPTY_SERVICES, type TripDraft } from "@/lib/plan/types";

function decodeDraft(encoded: string | undefined): TripDraft | null {
  if (!encoded) return null;
  try {
    const json = decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    const parsed = JSON.parse(json) as Partial<TripDraft>;
    if (!Array.isArray(parsed.cart)) return null;
    return {
      ...EMPTY_DRAFT,
      ...parsed,
      group: { ...EMPTY_GROUP, ...(parsed.group ?? {}) },
      services: { ...EMPTY_SERVICES, ...(parsed.services ?? {}) },
    };
  } catch {
    return null;
  }
}

export function SharedView({ encoded }: { encoded: string | undefined }) {
  const draft = useMemo(() => decodeDraft(encoded), [encoded]);

  if (!draft) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <h1 className="text-2xl font-semibold text-navy">This link isn&apos;t valid</h1>
        <p className="mt-2 max-w-prose text-base text-text-grey">
          The shared plan link is missing or couldn&apos;t be read. Ask whoever sent it for a fresh link.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="rounded-xl bg-navy/[0.04] px-4 py-3 text-sm text-navy">
        This is a plan shared with you. Prices are estimates.
      </div>

      <div className="mt-6">
        <PlanSummaryPrintable draft={draft} />
      </div>
    </main>
  );
}
