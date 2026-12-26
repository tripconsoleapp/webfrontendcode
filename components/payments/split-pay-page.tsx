"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Building2, Check, CreditCard, QrCode, RefreshCcw } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatCurrency } from "@/lib/mock-trips";
import { PaymentMethod } from "@/lib/listing-draft";
import { paymentMethodLabel } from "@/lib/trip-operations";
import { useIsClient } from "@/lib/admin/browser-store";
import { paySplitShare, useSplitCollections } from "@/lib/split-payments";

const METHODS: { id: PaymentMethod; icon: typeof CreditCard; description: string }[] = [
  { id: "upi", icon: QrCode, description: "Google Pay, PhonePe, BHIM" },
  { id: "card", icon: CreditCard, description: "Visa, Mastercard, Amex" },
  { id: "netbanking", icon: Building2, description: "All major Indian banks" },
];

/** The page a traveller opens from their split payment link. */
export function SplitPayPage({ token, memberId }: { token: string; memberId: string | null }) {
  const isClient = useIsClient();
  const shouldReduce = useReducedMotion();
  const collections = useSplitCollections();
  const [method, setMethod] = useState<PaymentMethod>("upi");
  const [cardLast4, setCardLast4] = useState("");
  const [processing, setProcessing] = useState(false);

  if (!isClient) {
    return <Shell><div className="h-40 w-full max-w-sm animate-pulse rounded-2xl bg-navy/[0.06]" /></Shell>;
  }

  const collection = collections.find((c) => c.token === token);
  if (!collection) {
    return (
      <Shell>
        <p className="font-heading text-lg font-semibold text-navy">This payment link isn&rsquo;t available.</p>
        <p className="mt-2 max-w-sm font-body text-sm text-text-grey">
          It may have been replaced by a newer link, or was opened in a different browser than the one that created it.
        </p>
      </Shell>
    );
  }

  const member = memberId ? collection.members.find((m) => m.id === memberId) : undefined;

  if (!member) {
    return (
      <div className="min-h-screen bg-[#FAF8F4]"><div className="mx-auto flex max-w-xl flex-col gap-6 px-5 py-8">
        <Header tripName={collection.tripName} reference={collection.reference} />
        <div>
          <p className="font-heading text-base font-semibold text-navy">Who are you?</p>
          <p className="mt-0.5 font-body text-sm text-text-grey">Pick your name to see and pay your share.</p>
        </div>
        <div className="flex flex-col divide-y divide-navy/10 rounded-2xl border border-navy/10 bg-white">
          {collection.members.map((m) => (
            <Link key={m.id} href={`/pay/${token}?m=${m.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-navy/[0.02]">
              <span className="font-body text-sm font-semibold text-navy">{m.name}</span>
              <span className={cn("font-body text-xs font-semibold", m.status === "paid" ? "text-navy" : "text-orange")}>
                {m.status === "paid" ? "Paid" : formatCurrency(m.share)}
              </span>
            </Link>
          ))}
        </div>
      </div></div>
    );
  }

  if (collection.closedAt && member.status !== "paid") {
    return (
      <Shell>
        <p className="font-heading text-lg font-semibold text-navy">Nothing to pay</p>
        <p className="mt-2 max-w-sm font-body text-sm text-text-grey">
          {collection.tripName} is already fully paid, so this link no longer takes payments.
        </p>
      </Shell>
    );
  }

  async function pay() {
    if (processing || !member) return;
    setProcessing(true);
    await new Promise((r) => setTimeout(r, shouldReduce ? 0 : 1200));
    paySplitShare(token, member.id, method, cardLast4);
    setProcessing(false);
  }

  if (member.status === "paid") {
    return (
      <Shell>
        <motion.span initial={shouldReduce ? undefined : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex h-14 w-14 items-center justify-center rounded-full bg-mint/50 text-navy">
          <Check size={26} />
        </motion.span>
        <p className="mt-4 font-heading text-lg font-semibold text-navy">Payment received</p>
        <p className="font-heading text-2xl font-bold text-navy">{formatCurrency(member.share)}</p>
        <p className="mt-2 max-w-sm font-body text-sm text-text-grey">
          Thank you, {member.name}. Your share for <span className="font-medium text-navy">{collection.tripName}</span> is paid.
        </p>
        <div className="mt-4 w-full max-w-sm rounded-2xl border border-navy/10 bg-white px-5 py-4 text-left">
          <Row label="Transaction" value={member.transactionId ?? "—"} />
          <Row label="Paid with" value={member.methodLabel ?? "—"} />
          <Row label="Date" value={member.paidAt ? new Date(member.paidAt).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—"} />
          {collection.reference && <Row label="Trip reference" value={collection.reference} />}
        </div>
        <p className="mt-4 font-body text-sm text-text-grey">You can close this page now.</p>
      </Shell>
    );
  }

  if (processing) {
    return (
      <Shell>
        <motion.span animate={{ rotate: shouldReduce ? 0 : 360 }} transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }} className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
          <RefreshCcw size={22} />
        </motion.span>
        <p className="mt-4 font-heading text-lg font-semibold text-navy">Processing your payment...</p>
        <p className="font-body text-sm text-text-grey">Please don&rsquo;t close this window.</p>
      </Shell>
    );
  }

  const canPay = method !== "card" || cardLast4.length === 4;

  return (
    <div className="min-h-screen bg-[#FAF8F4]"><div className="mx-auto flex max-w-xl flex-col gap-6 px-5 py-8">
      <Header tripName={collection.tripName} reference={collection.reference} />

      <div className="rounded-2xl border border-navy/10 bg-white p-6">
        <p className="font-body text-sm text-text-grey">Hi {member.name}, your share</p>
        <p className="mt-1 font-heading text-3xl font-bold text-navy">{formatCurrency(member.share)}</p>
        <p className="mt-1 font-body text-xs text-text-grey">
          {formatCurrency(collection.amount)} split among {collection.members.length} travellers
        </p>
      </div>

      <div>
        <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Payment Method</p>
        <div className="mt-2 flex flex-col gap-2">
          {METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMethod(m.id)}
              className={cn("flex items-center gap-3 rounded-xl border bg-white px-4 py-3 text-left transition-colors", method === m.id ? "border-orange bg-orange/5" : "border-navy/15 hover:border-navy/30")}
            >
              <m.icon size={18} className={method === m.id ? "text-orange" : "text-navy/50"} />
              <span>
                <span className="block font-body text-sm font-semibold text-navy">{paymentMethodLabel(m.id)}</span>
                <span className="block font-body text-xs text-text-grey">{m.description}</span>
              </span>
              {method === m.id && <Check size={14} className="ml-auto text-orange" />}
            </button>
          ))}
        </div>
        {method === "card" && (
          <input
            value={cardLast4}
            onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="Last 4 digits of card (test only)"
            inputMode="numeric"
            className="mt-3 w-full max-w-xs rounded-xl border border-navy/15 bg-white px-3.5 py-2.5 font-body text-sm text-navy placeholder:text-text-grey/50 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/10"
          />
        )}
        <p className="mt-2 font-body text-xs text-text-grey">This is a mock payment environment — no real transaction occurs.</p>
      </div>

      <button
        type="button"
        disabled={!canPay}
        onClick={pay}
        className="inline-flex w-full items-center justify-center rounded-full bg-orange px-6 py-3.5 font-body text-sm font-semibold text-white transition-colors hover:bg-orange/90 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Pay {formatCurrency(member.share)}
      </button>
    </div></div>
  );
}

function Header({ tripName, reference }: { tripName: string; reference: string | null }) {
  return (
    <div>
      <p className="font-body text-xs font-semibold uppercase tracking-wide text-orange">TripConsole · Trip Payment</p>
      <h1 className="font-heading text-xl font-bold text-navy">{tripName}</h1>
      {reference && <p className="font-body text-sm text-text-grey">{reference}</p>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="font-body text-xs text-text-grey">{label}</span>
      <span className="font-body text-sm font-medium text-navy">{value}</span>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-[#FAF8F4] px-6 text-center">{children}</div>;
}
