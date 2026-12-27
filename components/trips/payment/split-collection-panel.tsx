"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, MessageCircle, RefreshCcw, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatCurrency } from "@/lib/mock-trips";
import { Traveler } from "@/lib/listing-draft";
import {
  SplitCollection,
  createSplitCollection,
  splitEvenly,
  splitPayUrl,
  splitPayers,
  splitProgress,
  whatsappNumber,
} from "@/lib/split-payments";

/** Organizer side of split payments: generate one link per traveller for
 *  their share, then watch the shares come in. */
export function SplitCollectionPanel({
  collection,
  tripId,
  tripName,
  reference,
  snapshotId,
  amountDue,
  travelers,
  expectedCount,
}: {
  collection: SplitCollection | null;
  tripId: string;
  tripName: string;
  reference: string | null;
  snapshotId: string;
  amountDue: number;
  travelers: Traveler[];
  expectedCount: number;
}) {
  const [copied, setCopied] = useState<string | null>(null);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const payers = splitPayers(travelers, expectedCount);

  function generate() {
    if (payers.length === 0 || amountDue <= 0) return;
    createSplitCollection({ tripId, tripName, reference, snapshotId, amount: amountDue, payers });
  }

  function copy(key: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000);
  }

  if (!collection) {
    if (amountDue <= 0 || payers.length === 0) return null;
    const shares = splitEvenly(amountDue, payers.length);
    return (
      <div className="rounded-2xl border border-navy/10 p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mint/40 text-navy"><Users size={16} /></span>
          <div>
            <p className="font-heading text-base font-semibold text-navy">Split the payment among travellers</p>
            <p className="mt-0.5 font-body text-sm text-text-grey">
              Send each traveller their own payment link for their share of {formatCurrency(amountDue)}. Payments show up here as they come in.
            </p>
            <p className="mt-2 font-body text-sm text-navy">
              {payers.length} travellers &middot; {formatCurrency(shares[shares.length - 1])} each
              {shares[0] !== shares[shares.length - 1] && <span className="text-text-grey"> (a few pay ₹1 more to cover rounding)</span>}
            </p>
            {travelers.length < expectedCount && (
              <p className="mt-1 font-body text-xs text-text-grey">
                {travelers.length} of {expectedCount} travellers are on the roster. The rest get numbered links you can send to anyone.
              </p>
            )}
          </div>
        </div>
        <button type="button" onClick={generate} className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-orange px-6 py-3 font-body text-sm font-semibold text-white transition-colors hover:bg-orange/90">
          Generate payment links
        </button>
      </div>
    );
  }

  const progress = splitProgress(collection);
  const pct = collection.amount > 0 ? Math.round((progress.collected / collection.amount) * 100) : 0;
  const allLinks = collection.members
    .map((m) => `${m.name} — ${formatCurrency(m.share)} — ${splitPayUrl(origin, collection.token, m.id)}`)
    .join("\n");

  return (
    <div className="rounded-2xl border border-navy/10">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-navy/10 p-6">
        <div>
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Split payment links</p>
          <p className="mt-1 font-heading text-lg font-bold text-navy">
            {progress.paidCount} of {progress.total} paid &middot; {formatCurrency(progress.collected)} of {formatCurrency(collection.amount)}
          </p>
          <div className="mt-2 h-2 w-64 max-w-full overflow-hidden rounded-full bg-navy/10">
            <div className="h-full rounded-full bg-mint" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => copy("all", allLinks)} className="inline-flex items-center gap-1.5 rounded-full border border-navy/20 px-4 py-2 font-body text-sm font-semibold text-navy transition-colors hover:bg-navy/5">
            {copied === "all" ? <Check size={14} /> : <Copy size={14} />} {copied === "all" ? "Copied" : "Copy all links"}
          </button>
          {progress.paidCount === 0 && !collection.closedAt && (
            <button type="button" onClick={generate} className="inline-flex items-center gap-1.5 rounded-full border border-navy/20 px-4 py-2 font-body text-sm font-semibold text-navy transition-colors hover:bg-navy/5">
              <RefreshCcw size={14} /> Recreate from roster
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col divide-y divide-navy/10">
        {collection.members.map((m) => {
          const url = splitPayUrl(origin, collection.token, m.id);
          const message = `Hi ${m.name}, your share for ${collection.tripName} is ${formatCurrency(m.share)}. Pay here: ${url}`;
          const wa = `https://wa.me/${whatsappNumber(m.phone)}?text=${encodeURIComponent(message)}`;
          return (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3">
              <div className="min-w-0">
                <p className="font-body text-sm font-semibold text-navy">{m.name}</p>
                <p className="font-body text-xs text-text-grey">
                  {m.status === "paid" && m.paidAt
                    ? `${m.methodLabel} · ${new Date(m.paidAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · ${m.transactionId}`
                    : m.phone ?? "No phone number"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-body text-sm font-semibold text-navy">{formatCurrency(m.share)}</span>
                <span className={cn("rounded-full px-2.5 py-0.5 font-body text-xs font-semibold", m.status === "paid" ? "bg-mint text-navy" : "bg-orange/10 text-orange")}>
                  {m.status === "paid" ? "Paid" : collection.closedAt ? "Not needed" : "Pending"}
                </span>
                {m.status !== "paid" && !collection.closedAt && (
                  <>
                    <button type="button" onClick={() => copy(m.id, url)} aria-label={`Copy payment link for ${m.name}`} className="inline-flex items-center gap-1 font-body text-xs font-semibold text-navy hover:text-orange">
                      {copied === m.id ? <Check size={13} /> : <Copy size={13} />} {copied === m.id ? "Copied" : "Copy"}
                    </button>
                    <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-body text-xs font-semibold text-navy hover:text-orange">
                      <MessageCircle size={13} /> WhatsApp
                    </a>
                    <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-body text-xs font-semibold text-navy hover:text-orange">
                      <ExternalLink size={13} /> Open
                    </a>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="border-t border-navy/10 px-6 py-3 font-body text-xs text-text-grey">
        {collection.closedAt ? "The trip is fully paid, so the unpaid links no longer take payments. " : ""}
        Demo: links open in this browser only, and no real money is collected.
      </p>
    </div>
  );
}
