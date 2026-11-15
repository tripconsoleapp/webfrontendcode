"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeftRight, Minus, Plus, X } from "lucide-react";
import { CalendarDateField, todayIso } from "@/components/dashboard/calendar-date-field";
import { LocationAutocompleteField } from "@/components/dashboard/location-autocomplete-field";
import { FormError } from "@/components/ui/form-error";

/** The KSRTC booking panel moved out of the dashboard hero (it now lives
 *  behind the "Bus ticket" service card) and into this compact modal —
 *  same From/To/Date/Passengers fields and the same /tickets/search
 *  destination, just opened on demand instead of always overlapping the
 *  hero. Full station names are shown (no truncation), and the dialog
 *  traps focus and closes on Escape or the backdrop/close button. */
export function BusTicketModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const shouldReduce = useReducedMotion();
  const [fromId, setFromId] = useState("kochi");
  const [toId, setToId] = useState("munnar");
  const [date, setDate] = useState(todayIso());
  const [passengers, setPassengers] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    const focusable = dialog?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusable?.[0]?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  function handleSwap() {
    setFromId(toId);
    setToId(fromId);
    setError(null);
  }

  function handleSearch() {
    if (!fromId || !toId) {
      setError("Select a valid From and To location from the suggestions.");
      return;
    }
    if (fromId === toId) {
      setError("Origin and destination cannot be the same.");
      return;
    }
    setError(null);
    const params = new URLSearchParams({ from: fromId, to: toId, date, passengers: String(passengers) });
    router.push(`/tickets/search?${params.toString()}`);
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Search KSRTC bus tickets"
          className="fixed inset-0 z-[1000] isolate flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-navy/50" />

          <motion.div
            ref={dialogRef}
            initial={shouldReduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            animate={shouldReduce ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={shouldReduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-lg rounded-[20px] border border-navy/10 bg-white p-6 shadow-xl sm:p-8"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-navy">Search Bus Tickets</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full text-text-grey transition-colors hover:bg-navy/5 hover:text-navy"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-6 flex flex-col gap-4">
              <div className="flex items-end gap-3">
                <LocationAutocompleteField
                  label="From"
                  value={fromId}
                  onChange={(id) => {
                    setFromId(id);
                    setError(null);
                  }}
                  excludeId={toId}
                  className="flex-1"
                />

                <button
                  type="button"
                  onClick={handleSwap}
                  aria-label="Swap from and to"
                  className="mb-[3px] flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-navy/10 text-navy transition-colors hover:bg-mint/15"
                >
                  <ArrowLeftRight size={14} />
                </button>

                <LocationAutocompleteField
                  label="To"
                  value={toId}
                  onChange={(id) => {
                    setToId(id);
                    setError(null);
                  }}
                  excludeId={fromId}
                  className="flex-1"
                />
              </div>

              <FormError message={error} />

              <div className="flex flex-wrap items-end gap-4">
                <CalendarDateField value={date} onChange={setDate} className="min-w-[160px] flex-1" />

                <div className="flex flex-col">
                  <span className="font-body text-[10px] font-semibold uppercase tracking-wide text-text-grey">Passengers</span>
                  <div className="mt-1 flex items-center gap-3 rounded-xl border border-navy/10 px-3 py-2">
                    <button
                      type="button"
                      onClick={() => setPassengers((p) => Math.max(1, p - 1))}
                      disabled={passengers <= 1}
                      aria-label="Fewer passengers"
                      className="flex h-6 w-6 items-center justify-center rounded-xl border border-navy/10 text-navy disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus size={11} />
                    </button>
                    <span className="w-4 text-center font-body text-sm font-semibold text-navy">{passengers}</span>
                    <button
                      type="button"
                      onClick={() => setPassengers((p) => Math.min(6, p + 1))}
                      disabled={passengers >= 6}
                      aria-label="More passengers"
                      className="flex h-6 w-6 items-center justify-center rounded-xl border border-navy/10 text-navy disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus size={11} />
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSearch}
                className="mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-orange px-5 py-3 font-body text-sm font-semibold text-white transition-colors hover:bg-orange/90"
              >
                Search buses
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
