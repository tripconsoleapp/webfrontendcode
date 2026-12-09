import { ReactNode } from "react";

/** Phase 3 (Operator Business Console redesign) — the shared layout for
 *  each category form's final "Review & Submit" step: a labeled card per
 *  group (mirrors the Basic Information / Details / Pricing grouping the
 *  form itself already uses) with a read-only field:value list, plus an
 *  optional image preview. Each form supplies its own rows from its own
 *  `values`/`details` — nothing here invents or reformats data. */
export function ReviewSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-5 sm:p-6">
      <h3 className="font-heading text-base font-semibold text-navy">{title}</h3>
      <dl className="mt-3 flex flex-col gap-2.5">{children}</dl>
    </div>
  );
}

export function ReviewRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{label}</dt>
      <dd className="font-body text-sm text-navy sm:text-right">{value || <span className="text-text-grey">Not set</span>}</dd>
    </div>
  );
}
