"use client";

import { useCallback, useState } from "react";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminFetch } from "@/lib/admin/backend-client";
import { useBackendData } from "@/lib/admin/use-backend-data";

interface RoomRates {
  id: string;
  roomTypeName: string;
  basePricePerNight: number;
  b2bRate: number | null;
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

/** B2B rate (paid to the hotel) and selling rate (paid by the organizer) of
 *  each room of one hotel. Organizers never receive the B2B rate. */
export function RoomRatesEditor({ listingId, title, onClose }: { listingId: string; title: string; onClose: () => void }) {
  const load = useCallback(() => adminFetch<{ roomTypes: RoomRates[] }>(`/hotel/${listingId}`), [listingId]);
  const { data, error } = useBackendData(load, true);
  return (
    <section className="rounded-2xl border border-navy/15 bg-white p-5" data-testid="room-rates" aria-label={`Room rates of ${title}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-semibold text-navy">Room rates · {title}</h2>
          <p className="font-body text-xs text-text-grey">Per room, per night. Organizers see only the selling rate. Submitted trips keep their price.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close room rates" className="rounded-full p-1.5 text-text-grey hover:bg-navy/5">
          <X size={16} />
        </button>
      </div>
      {error ? (
        <p className="mt-4 font-body text-sm text-red-700">{error}</p>
      ) : !data ? (
        <p className="mt-4 flex items-center gap-2 font-body text-sm text-text-grey">
          <Loader2 size={15} className="animate-spin" /> Loading rates…
        </p>
      ) : (
        <ul className="mt-4 flex flex-col divide-y divide-navy/10">
          {data.roomTypes.map((room) => (
            <RoomRow key={room.id} room={room} />
          ))}
        </ul>
      )}
    </section>
  );
}

function RoomRow({ room }: { room: RoomRates }) {
  const [saved, setSaved] = useState(room);
  const [b2b, setB2b] = useState(room.b2bRate === null ? "" : String(room.b2bRate));
  const [selling, setSelling] = useState(String(room.basePricePerNight));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const cost = Number(b2b);
  const price = Number(selling);
  const filled = cost > 0 && price > 0;
  const belowCost = filled && price < cost;
  const changed = cost !== (saved.b2bRate ?? 0) || price !== saved.basePricePerNight;

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      setSaved(await adminFetch<RoomRates>(`/hotel/room-types/${room.id}/rates`, { method: "PATCH", body: { b2bRate: cost, sellingPrice: price } }));
      setMessage({ ok: true, text: "Saved" });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Couldn't save the rates." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="grid gap-3 py-4 sm:grid-cols-[1.4fr_1fr_1fr_1fr_auto] sm:items-end" data-room={room.roomTypeName}>
      <p className="font-body text-sm font-semibold text-navy sm:pb-3">{room.roomTypeName}</p>
      <Input label="B2B rate (₹)" type="number" min={1} value={b2b} placeholder="Not set" onChange={(e) => { setB2b(e.target.value); setMessage(null); }} />
      <Input label="Selling rate (₹)" type="number" min={1} value={selling} onChange={(e) => { setSelling(e.target.value); setMessage(null); }} />
      <p className={`font-body text-sm sm:pb-3 ${belowCost ? "text-red-700" : "text-navy"}`} data-testid="room-margin">
        {!filled ? "Margin —" : belowCost ? "Selling is below B2B" : `Margin ${inr(price - cost)} (${Math.round(((price - cost) / price) * 1000) / 10}%)`}
      </p>
      <div className="flex items-center gap-2 sm:pb-1">
        <Button variant="accent" size="sm" onClick={save} disabled={!filled || belowCost || !changed || saving} className="disabled:opacity-40">
          {saving ? "Saving…" : "Save"}
        </Button>
        {message && (
          <span role="status" className={`font-body text-xs ${message.ok ? "text-emerald-700" : "text-red-700"}`}>
            {message.text}
          </span>
        )}
      </div>
    </li>
  );
}
