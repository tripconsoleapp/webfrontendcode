"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminFetch } from "@/lib/admin/backend-client";
import { useBackendData } from "@/lib/admin/use-backend-data";
import type { PricingSettings } from "@/lib/facilitation-charge";
import { facilitationCharge } from "@/lib/trip-operations";

const EXAMPLE = 20000;
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const loadPricing = () => adminFetch<PricingSettings>("/settings/pricing");

/** The one percentage added to every new trip (PATCH /settings/pricing). */
export function FacilitationChargeSetting() {
  const { data, error, reload } = useBackendData(loadPricing, true);
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  if (error) return <p className="rounded-2xl bg-red-50 p-4 font-body text-sm text-red-700">{error}</p>;
  if (!data) {
    return (
      <p className="flex items-center gap-2 py-10 font-body text-sm text-text-grey">
        <Loader2 size={16} className="animate-spin" /> Loading pricing…
      </p>
    );
  }

  const text = draft ?? String(data.facilitationChargePercent);
  const value = Number(text);
  const valid = text.trim() !== "" && value >= data.minPercent && value <= data.maxPercent && Number.isInteger(Math.round(value * 1000) / 100);
  const changed = value !== data.facilitationChargePercent;

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const saved = await adminFetch<PricingSettings>("/settings/pricing", { method: "PATCH", body: { facilitationChargePercent: value } });
      setMessage({ ok: true, text: `Saved. New trips are charged ${saved.facilitationChargePercent}%.` });
      setDraft(String(saved.facilitationChargePercent));
      reload();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Couldn't save the charge." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-4 pb-10" data-testid="facilitation-charge-setting">
      <div className="flex flex-col gap-4 rounded-2xl border border-navy/10 bg-white p-5">
        <div>
          <h2 className="font-heading text-base font-semibold text-navy">Facilitation charge</h2>
          <p className="mt-1 font-body text-sm text-text-grey">
            Added to the services of every new trip and booking. Organizers see it before they submit. Trips already submitted keep the percentage they were submitted with.
          </p>
        </div>
        <Input
          label={`Charge (${data.minPercent}–${data.maxPercent}%)`}
          type="number"
          inputMode="decimal"
          min={data.minPercent}
          max={data.maxPercent}
          step={0.5}
          value={text}
          onChange={(e) => {
            setDraft(e.target.value);
            setMessage(null);
          }}
          error={valid ? undefined : `Enter ${data.minPercent} to ${data.maxPercent}, with at most one decimal.`}
        />
        {valid && (
          <p className="rounded-xl bg-navy/[0.03] p-3 font-body text-sm text-navy">
            Example: services of {inr(EXAMPLE)} + {value}% ({inr(facilitationCharge(EXAMPLE, value))}) = <strong>{inr(EXAMPLE + facilitationCharge(EXAMPLE, value))}</strong>
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="accent" size="sm" onClick={save} disabled={!valid || !changed || saving} className="disabled:opacity-40">
            {saving ? "Saving…" : "Save charge"}
          </Button>
          {message && (
            <p role="status" className={`font-body text-sm ${message.ok ? "text-emerald-700" : "text-red-700"}`}>
              {message.text}
            </p>
          )}
        </div>
      </div>
      <p className="font-body text-sm text-text-grey">
        Hotel B2B and selling rates are set per room in{" "}
        <Link href="/admin/services" className="font-semibold text-orange underline underline-offset-2">
          Services
        </Link>
        .
      </p>
    </div>
  );
}
