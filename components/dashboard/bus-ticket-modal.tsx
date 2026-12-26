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

  const PASSENGERS_MIN = 1;
  const PASSENGERS_MAX = 6;
  const [isEditingPassengers, setIsEditingPassengers] = useState(false);
  const [passengersDraft, setPassengersDraft] = useState(String(passengers));
  const [passengersError, setPassengersError] = useState<string | null>(null);
  const passengersInputRef = useRef<HTMLInputElement>(null);
  const passengersErrorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (passengersErrorTimeoutRef.current) clearTimeout(passengersErrorTimeoutRef.current);
    };
  }, []);

  const passengersDraftAsNumber = Number(passengersDraft);
  const effectivePassengers =
    isEditingPassengers && passengersDraft.trim() !== "" && Number.isFinite(passengersDraftAsNumber)
      ? passengersDraftAsNumber
      : passengers;

  function showPassengersError(message: string) {
    setPassengersError(message);
    if (passengersErrorTimeoutRef.current) clearTimeout(passengersErrorTimeoutRef.current);
    passengersErrorTimeoutRef.current = setTimeout(() => setPassengersError(null), 2500);
  }

  function startEditingPassengers() {
    setPassengersDraft(String(passengers));
    setPassengersError(null);
    setIsEditingPassengers(true);
  }

  function commitPassengers(): boolean {
    const trimmed = passengersDraft.trim();
    if (trimmed === "") {
      showPassengersError("Enter a number");
      return false;
    }
    const parsed = Number(trimmed);
    if (Number.isNaN(parsed)) {
      showPassengersError("Enter a valid number");
      return false;
    }
    if (!Number.isInteger(parsed)) {
      showPassengersError("Enter a whole number");
      return false;
    }
    if (parsed < PASSENGERS_MIN) {
      showPassengersError(`Minimum is ${PASSENGERS_MIN}`);
      return false;
    }
    if (parsed > PASSENGERS_MAX) {
      showPassengersError(`Maximum is ${PASSENGERS_MAX}`);
      return false;
    }
    if (parsed !== passengers) setPassengers(parsed);
    return true;
  }

  function stepPassengers(direction: 1 | -1) {
    const next = Math.max(PASSENGERS_MIN, Math.min(PASSENGERS_MAX, effectivePassengers + direction));
    setIsEditingPassengers(false);
    setPassengersError(null);
    setPassengers(next);
  }

  function handlePassengersKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      if (commitPassengers()) {
        setIsEditingPassengers(false);
      } else {
        passengersInputRef.current?.select();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setPassengersError(null);
      setIsEditingPassengers(false);
    }
  }

  function handlePassengersBlur() {
    commitPassengers();
    setIsEditingPassengers(false);
  }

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
                      onClick={() => stepPassengers(-1)}
                      disabled={effectivePassengers <= PASSENGERS_MIN}
                      aria-label="Fewer passengers"
                      className="flex h-6 w-6 items-center justify-center rounded-xl border border-navy/10 text-navy disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus size={11} />
                    </button>
                    <div className="relative flex items-center justify-center">
                      {isEditingPassengers ? (
                        <input
                          ref={passengersInputRef}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={1}
                          value={passengersDraft}
                          autoFocus
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) => setPassengersDraft(e.target.value.replace(/\D/g, ""))}
                          onKeyDown={handlePassengersKeyDown}
                          onBlur={handlePassengersBlur}
                          aria-label="Number of passengers"
                          aria-invalid={passengersError ? true : undefined}
                          className="w-6 rounded bg-white text-center font-body text-sm font-semibold text-navy outline-none ring-1 ring-navy/20 focus:ring-2 focus:ring-navy/40"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={startEditingPassengers}
                          aria-label={`${passengers} passengers. Click to enter a value.`}
                          className="w-4 rounded text-center font-body text-sm font-semibold text-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/30"
                        >
                          {passengers}
                        </button>
                      )}

                      {passengersError && (
                        <div
                          role="alert"
                          className="absolute left-1/2 top-full z-10 mt-1 w-max max-w-[8rem] -translate-x-1/2 rounded-md bg-destructive px-2 py-1 text-center font-body text-[11px] font-medium text-white shadow-md"
                        >
                          {passengersError}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => stepPassengers(1)}
                      disabled={effectivePassengers >= PASSENGERS_MAX}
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
