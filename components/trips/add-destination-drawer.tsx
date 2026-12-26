"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Clock, Minus, Plus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { buttonVariants } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { SharedLocationPicker, type GeocodedPlace } from "@/components/trips/location/shared-location-picker";
import { KeralaLocation, formatDuration } from "@/lib/kerala-locations";
import { DestinationStop } from "@/components/trips/itinerary-stop-card";
import { useIsDesktop } from "@/lib/use-is-desktop";
import { FormError } from "@/components/ui/form-error";
import { useRoadRoute } from "@/lib/use-road-route";

interface AddDestinationDrawerProps {
  open: boolean;
  previousStop: KeralaLocation;
  /** The start location plus every destination already on the route
   *  (including the one being edited, if any) — shown on the picker's
   *  map as small numbered markers for context. */
  contextStops: KeralaLocation[];
  editingStop?: DestinationStop;
  /** Optional and additive — when adding (not editing) and this is set, the
   *  picker opens already showing this place instead of blank, e.g. after a
   *  map tap elsewhere has already resolved a place. Ignored while editing.
   *  Omitted (the default everywhere today) means the drawer opens exactly
   *  as before. */
  initialPlace?: GeocodedPlace | null;
  /** The trip starts and ends on the same day, so a new stop starts out
   *  without an overnight stay. */
  oneDayTrip?: boolean;
  onClose: () => void;
  onSubmit: (stop: DestinationStop) => void;
  /** Set while a backend save is in flight (Start-from-Scratch trips only —
   *  see destinations-flow.tsx). Undefined/false everywhere else, so the
   *  drawer behaves exactly as before when there's no backend to wait on. */
  submitting?: boolean;
  submitError?: string | null;
}

export function AddDestinationDrawer({
  open,
  previousStop,
  contextStops,
  editingStop,
  initialPlace,
  oneDayTrip = false,
  onClose,
  onSubmit,
  submitting,
  submitError,
}: AddDestinationDrawerProps) {
  const [place, setPlace] = useState<GeocodedPlace | null>(null);
  // Overnight accommodation and hotel-night count stay independent of how
  // long the user plans to actually spend at the destination (visitMinutes
  // below) — Phase 1 of the duration/visit-time rework. There's no stepper
  // for `nights` yet (out of scope for this phase); it only ever comes from
  // an existing stop being edited, defaulting to 1 for a new overnight stop.
  const [overnight, setOvernight] = useState(true);
  const [nights, setNights] = useState(1);
  const isDesktop = useIsDesktop();

  const DEFAULT_VISIT_MINUTES = 120;
  const VISIT_MINUTES_MIN = 15;
  const VISIT_MINUTES_MAX = 720;
  const VISIT_MINUTES_STEP = 15;
  const [visitMinutes, setVisitMinutes] = useState(DEFAULT_VISIT_MINUTES);
  // True until the user explicitly edits the value — lets the UI clearly
  // label it as an estimate vs. a value the user has confirmed/entered.
  const [visitMinutesIsEstimate, setVisitMinutesIsEstimate] = useState(true);
  const [isEditingVisit, setIsEditingVisit] = useState(false);
  const [visitDraft, setVisitDraft] = useState(String(visitMinutes));
  const [visitError, setVisitError] = useState<string | null>(null);
  const visitInputRef = useRef<HTMLInputElement>(null);
  const visitErrorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (visitErrorTimeoutRef.current) clearTimeout(visitErrorTimeoutRef.current);
    };
  }, []);

  const visitDraftAsNumber = Number(visitDraft);
  const effectiveVisitMinutes =
    isEditingVisit && visitDraft.trim() !== "" && Number.isFinite(visitDraftAsNumber)
      ? visitDraftAsNumber
      : visitMinutes;

  function formatVisitDuration(totalMinutes: number) {
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  }

  function showVisitError(message: string) {
    setVisitError(message);
    if (visitErrorTimeoutRef.current) clearTimeout(visitErrorTimeoutRef.current);
    visitErrorTimeoutRef.current = setTimeout(() => setVisitError(null), 2500);
  }

  function startEditingVisit() {
    setVisitDraft(String(visitMinutes));
    setVisitError(null);
    setIsEditingVisit(true);
  }

  function commitVisit(): boolean {
    const trimmed = visitDraft.trim();
    if (trimmed === "") {
      showVisitError("Enter a number");
      return false;
    }
    const parsed = Number(trimmed);
    if (Number.isNaN(parsed)) {
      showVisitError("Enter a valid number");
      return false;
    }
    if (!Number.isInteger(parsed)) {
      showVisitError("Enter a whole number");
      return false;
    }
    if (parsed < VISIT_MINUTES_MIN) {
      showVisitError(`Minimum is ${VISIT_MINUTES_MIN} minutes`);
      return false;
    }
    if (parsed > VISIT_MINUTES_MAX) {
      showVisitError(`Maximum is ${Math.round(VISIT_MINUTES_MAX / 60)} hours`);
      return false;
    }
    if (parsed !== visitMinutes) setVisitMinutes(parsed);
    setVisitMinutesIsEstimate(false);
    return true;
  }

  function stepVisit(direction: 1 | -1) {
    const next = Math.max(VISIT_MINUTES_MIN, Math.min(VISIT_MINUTES_MAX, effectiveVisitMinutes + direction * VISIT_MINUTES_STEP));
    setIsEditingVisit(false);
    setVisitError(null);
    setVisitMinutes(next);
    setVisitMinutesIsEstimate(false);
  }

  function handleVisitKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      if (commitVisit()) {
        setIsEditingVisit(false);
      } else {
        visitInputRef.current?.select();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setVisitError(null);
      setIsEditingVisit(false);
    }
  }

  function handleVisitBlur() {
    commitVisit();
    setIsEditingVisit(false);
  }

  const isEditing = Boolean(editingStop);

  useEffect(() => {
    if (!open) return;
    if (editingStop) {
      setPlace({ id: editingStop.id, name: editingStop.name, district: editingStop.district, lat: editingStop.lat, lng: editingStop.lng });
      setOvernight(editingStop.overnight);
      setNights(Math.max(1, editingStop.nights || 1));
      setVisitMinutes(editingStop.visitMinutes ?? DEFAULT_VISIT_MINUTES);
      setVisitMinutesIsEstimate(editingStop.visitMinutesIsEstimate ?? true);
    } else {
      setPlace(initialPlace ?? null);
      setOvernight(!oneDayTrip);
      setNights(1);
      setVisitMinutes(DEFAULT_VISIT_MINUTES);
      setVisitMinutesIsEstimate(true);
    }
  }, [open, editingStop, initialPlace, oneDayTrip]);

  // Real road distance/time (lib/routing.ts) for just this one leg,
  // previousStop → the place being added/edited — replaces the old
  // straight-line driveTimeBetween estimate this drawer used to show.
  const routePoints = place ? [previousStop, { lat: place.lat, lng: place.lng }] : [];
  const { legs: drawerLegs, loading: drawerRouteLoading } = useRoadRoute(routePoints);
  const travelLeg = drawerLegs[0];

  // Don't mark the stop currently being edited as a context marker on its
  // own picker — it would just sit exactly under the active pin.
  const markerStops = contextStops.filter((s) => s.id !== editingStop?.id);

  function handleSubmit() {
    if (!place) return;
    onSubmit({
      id: place.id,
      name: place.name,
      district: place.district,
      x: 0,
      y: 0,
      lat: place.lat,
      lng: place.lng,
      nights: overnight ? nights : 0,
      overnight,
      visitMinutes,
      visitMinutesIsEstimate,
      backendId: editingStop?.backendId,
    });
  }

  const panelMotion = isDesktop
    ? {
        initial: { x: "100%" },
        animate: { x: 0 },
        exit: { x: "100%" },
      }
    : {
        initial: { y: "100%" },
        animate: { y: 0 },
        exit: { y: "100%" },
      };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={isEditing ? "Edit destination" : "Add destination"}
          className="fixed inset-0 z-[1000] isolate flex items-stretch justify-end lg:items-stretch"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="absolute inset-0 bg-navy/50"
          />

          <motion.div
            {...panelMotion}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "relative z-10 flex min-w-0 w-full flex-col overflow-hidden bg-white shadow-xl",
              isDesktop
                ? "h-full max-w-lg rounded-l-2xl"
                : "mt-auto max-h-[90vh] rounded-t-2xl"
            )}
          >
            <div className="flex items-center justify-between px-6 pt-6 pb-4">
              <h2 className="font-heading text-2xl font-semibold text-navy">
                {isEditing ? "Edit Destination" : "Add Destination"}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full text-text-grey transition-colors hover:bg-navy/5 hover:text-navy"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 pb-6">
              {!isEditing && (
                <SharedLocationPicker value={place} onChange={setPlace} contextStops={markerStops} showFooter={false} compact />
              )}

              {isEditing && place && (
                <div>
                  <p className="font-heading text-base font-semibold text-navy">{place.name}</p>
                  <p className="font-body text-xs text-text-grey">{place.district}</p>
                </div>
              )}

              <div>
                <div className="flex items-baseline gap-1.5">
                  <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
                    How long will you spend here?
                  </p>
                  {visitMinutesIsEstimate && (
                    <span className="font-body text-[10px] font-medium text-text-grey">(estimated)</span>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between rounded-full bg-navy/[0.03] px-2 py-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={() => stepVisit(-1)}
                    disabled={effectiveVisitMinutes <= VISIT_MINUTES_MIN}
                    aria-label="Decrease visit duration"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-navy shadow-sm transition-shadow hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus size={14} />
                  </motion.button>

                  <div className="relative flex items-center justify-center">
                    {isEditingVisit ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          ref={visitInputRef}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={3}
                          value={visitDraft}
                          autoFocus
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) => setVisitDraft(e.target.value.replace(/\D/g, ""))}
                          onKeyDown={handleVisitKeyDown}
                          onBlur={handleVisitBlur}
                          aria-label="Visit duration in minutes"
                          aria-invalid={visitError ? true : undefined}
                          className="w-12 rounded bg-white text-center font-body text-base font-semibold text-navy outline-none ring-1 ring-navy/20 focus:ring-2 focus:ring-navy/40"
                        />
                        <span className="font-body text-sm text-text-grey">min</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={startEditingVisit}
                        aria-label={`${formatVisitDuration(visitMinutes)}${visitMinutesIsEstimate ? ", estimated" : ""}. Click to enter a value.`}
                        className="rounded px-1 font-body text-base font-semibold text-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/30"
                      >
                        <AnimatePresence mode="wait">
                          <motion.span
                            key={visitMinutes}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.15 }}
                          >
                            {formatVisitDuration(visitMinutes)}
                          </motion.span>
                        </AnimatePresence>
                      </button>
                    )}

                    {visitError && (
                      <div
                        role="alert"
                        className="absolute left-1/2 top-full z-10 mt-1 w-max max-w-[9rem] -translate-x-1/2 rounded-md bg-destructive px-2 py-1 text-center font-body text-[11px] font-medium text-white shadow-md"
                      >
                        {visitError}
                      </div>
                    )}
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={() => stepVisit(1)}
                    aria-label="Increase visit duration"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-navy shadow-sm transition-shadow hover:shadow-md"
                  >
                    <Plus size={14} />
                  </motion.button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-body text-base text-navy">
                  Add overnight stay?
                </span>
                <Switch
                  checked={overnight}
                  onCheckedChange={setOvernight}
                  label="Add overnight stay"
                />
              </div>
              <AnimatePresence>
                {overnight && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden font-body text-xs font-medium text-navy"
                  >
                    Overnight stay included
                  </motion.p>
                )}
              </AnimatePresence>

              {place && (
                <div
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-4 py-3 font-body text-base text-navy",
                    travelLeg?.status === "unavailable" ? "bg-orange/10" : "bg-mint/15"
                  )}
                >
                  <Clock size={14} className="shrink-0 text-navy/70" />
                  {drawerRouteLoading ? (
                    <>Calculating road route from {previousStop.name}...</>
                  ) : travelLeg?.status === "ok" ? (
                    <>
                      Estimated travel time from {previousStop.name}:{" "}
                      <span className="font-semibold">~{formatDuration(travelLeg.durationMin / 60)}</span> ({travelLeg.distanceKm} km)
                    </>
                  ) : travelLeg?.status === "unavailable" ? (
                    <>Road route unavailable from {previousStop.name}</>
                  ) : null}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 bg-navy/[0.02] px-6 py-4">
              {submitError && <FormError message={submitError} />}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="flex-1 rounded-full border border-navy/15 py-3 font-body text-base font-medium text-navy transition-colors hover:bg-navy/5 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!place || submitting}
                  onClick={handleSubmit}
                  className={buttonVariants({
                    variant: "accent",
                    className: "flex-1 disabled:cursor-not-allowed disabled:opacity-40",
                  })}
                >
                  {submitting ? "Saving..." : isEditing ? "Save Changes" : "Add to Route"}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
