"use client";

import { useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

interface CounterInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

export function CounterInput({
  label,
  value,
  onChange,
  min = 0,
  max = 999,
}: CounterInputProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const errorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current);
    };
  }, []);

  // The value a +/- click should step from: the number being typed while
  // editing (so a click right after typing steps from what was just typed,
  // not the stale last-committed value), otherwise the committed value.
  const draftAsNumber = Number(draft);
  const effectiveValue =
    isEditing && draft.trim() !== "" && Number.isFinite(draftAsNumber)
      ? draftAsNumber
      : value;

  function showError(message: string) {
    setError(message);
    if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current);
    errorTimeoutRef.current = setTimeout(() => setError(null), 2500);
  }

  function startEditing() {
    setDraft(String(value));
    setError(null);
    setIsEditing(true);
  }

  // Validates the draft against this field's own min/max (each call site's
  // existing business rule), preserving the last valid value on failure.
  function commit(): boolean {
    const trimmed = draft.trim();
    if (trimmed === "") {
      showError("Enter a number");
      return false;
    }
    const parsed = Number(trimmed);
    if (Number.isNaN(parsed)) {
      showError("Enter a valid number");
      return false;
    }
    if (!Number.isInteger(parsed)) {
      showError("Enter a whole number");
      return false;
    }
    if (parsed < min) {
      showError(`Minimum is ${min}`);
      return false;
    }
    if (parsed > max) {
      showError(`Maximum is ${max}`);
      return false;
    }
    if (parsed !== value) onChange(parsed);
    return true;
  }

  function handleStep(direction: 1 | -1) {
    const next = Math.max(min, Math.min(max, effectiveValue + direction));
    setIsEditing(false);
    setError(null);
    onChange(next);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      if (commit()) {
        setIsEditing(false);
      } else {
        inputRef.current?.select();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setError(null);
      setIsEditing(false);
    }
  }

  function handleBlur() {
    commit();
    setIsEditing(false);
  }

  return (
    <div className="flex items-center justify-between rounded-xl bg-navy/[0.03] px-4 py-3">
      <span className="font-body text-base text-navy">{label}</span>
      <div className="flex items-center gap-3">
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => handleStep(-1)}
          disabled={effectiveValue <= min}
          aria-label={`Decrease ${label}`}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-navy shadow-sm transition-shadow hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus size={14} />
        </motion.button>

        <div className="relative flex h-6 w-11 items-center justify-center">
          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={5}
              value={draft}
              autoFocus
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
              onKeyDown={handleKeyDown}
              onBlur={handleBlur}
              aria-label={`${label} count`}
              aria-invalid={error ? true : undefined}
              className="w-full rounded bg-white text-center font-body text-base font-semibold text-navy outline-none ring-1 ring-navy/20 focus:ring-2 focus:ring-navy/40"
            />
          ) : (
            <button
              type="button"
              onClick={startEditing}
              aria-label={`${label}: ${value}. Click to enter a value.`}
              className="relative h-full w-full overflow-hidden rounded font-body text-base font-semibold text-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/30"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={value}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.18 }}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  {value}
                </motion.span>
              </AnimatePresence>
            </button>
          )}

          {error && (
            <div
              role="alert"
              className="absolute left-1/2 top-full z-10 mt-1 w-max max-w-[9rem] -translate-x-1/2 rounded-md bg-destructive px-2 py-1 text-center font-body text-[11px] font-medium text-white shadow-md"
            >
              {error}
            </div>
          )}
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => handleStep(1)}
          disabled={effectiveValue >= max}
          aria-label={`Increase ${label}`}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-navy shadow-sm transition-shadow hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus size={14} />
        </motion.button>
      </div>
    </div>
  );
}
