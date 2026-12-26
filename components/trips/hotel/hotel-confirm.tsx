"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion } from "motion/react";
import { AlertTriangle, ArrowRight, Check } from "lucide-react";
import { formatCurrency } from "@/lib/mock-trips";
import {
  DestinationStay,
  PendingHotelSelection,
  getBackendTripId,
  getServicesDraft,
  saveServicesDraft,
} from "@/lib/listing-draft";
import { buildStayPricing, describeStaySchedule, evaluateBookingRevalidation, formatStayDate, nightsLabel } from "@/lib/hotel-stays";
import { useHotelSchedule } from "@/lib/use-hotel-schedule";
import { HotelContextHeader } from "./hotel-context-header";
import { useAuth } from "@/lib/auth-context";
import { ApiError } from "@/lib/api-client";
import { createHotelService, deleteHotelService } from "@/lib/hotel-service-api";
import { FormError } from "@/components/ui/form-error";

export function HotelConfirm({ destinationId, template }: { destinationId: string; template?: string }) {
  const router = useRouter();
  const templateQuery = template ? `?template=${template}` : "";
  const { authedFetch } = useAuth();

  const [pending, setPending] = useState<PendingHotelSelection | null>(null);
  const [stay, setStay] = useState<DestinationStay | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  // Phase 2d follow-up — explicit acknowledgement that the organizer has
  // seen the engine's updated dates and wants to proceed with THOSE dates
  // instead of whatever was stored when they started this booking. Reset
  // whenever the underlying mismatch itself changes, so accepting one
  // review never silently carries over to a later, different mismatch.
  const [datesAccepted, setDatesAccepted] = useState(false);

  const { loading: scheduleLoading, result: hotelSchedule } = useHotelSchedule();

  useEffect(() => {
    const draft = getServicesDraft();
    if (draft.hotel.pending?.destinationId === destinationId) {
      setPending(draft.hotel.pending);
    }
    setStay(draft.hotel.stays.find((s) => s.destinationId === destinationId) ?? null);
    setDatesAccepted(false);
  }, [destinationId]);

  if (!pending || !stay) {
    return (
      <div className="flex flex-col gap-6">
        <HotelContextHeader backHref={`/trips/create/services/hotel${templateQuery}`} eyebrow="Select Hotels · Confirm" />
        <div className="h-32 animate-pulse rounded-2xl bg-navy/[0.04]" />
      </div>
    );
  }

  const scheduleMeta = describeStaySchedule(stay, hotelSchedule?.stays ?? []);
  const scheduledEntry = hotelSchedule?.stays.find((s) => s.destinationId === destinationId);

  // "Has anything that would change this stay's dates changed since Hotel
  // Overview last computed them?" is answered by recomputing the schedule
  // fresh right now and comparing — a destination/date/route input change
  // always shows up as a different checkIn/checkOut here, since the engine
  // is a pure function of those inputs; no separate input-diffing needed.
  const { canSubmit, needsReview, scheduleUnavailable, effectiveCheckIn, effectiveCheckOut, effectiveNights } = evaluateBookingRevalidation(
    stay,
    scheduleLoading,
    hotelSchedule?.stays ?? null,
    datesAccepted
  );

  // Pricing follows the dates actually about to be submitted — once the
  // organizer accepts an updated range with a different night count, the
  // total shown here (and written on submit) reflects that, never the
  // stay's stale night count.
  const pricing = buildStayPricing(pending.rooms, effectiveNights);
  const roomCount = pending.rooms.reduce((sum, r) => sum + r.quantity, 0);
  const guestsCovered = pending.rooms.reduce((sum, r) => sum + r.quantity * r.capacity, 0);

  async function handleAddToTrip() {
    // Defensive re-check — the submit button is already disabled unless
    // canSubmit is true, but never let a stale click (e.g. a race between
    // the schedule resolving and a queued click) slip a booking through
    // with dates the organizer hasn't actually reviewed.
    if (!canSubmit) return;

    let updatedStay: DestinationStay = {
      ...stay!,
      checkIn: effectiveCheckIn,
      checkOut: effectiveCheckOut,
      nights: effectiveNights,
      status: "booked",
      hotel: pending!.hotel,
      rooms: pending!.rooms,
      total: pricing.total,
    };

    const backendTripId = getBackendTripId();
    if (backendTripId) {
      setSubmitting(true);
      setSyncError(null);
      try {
        // Reconfirming (same or a different hotel) never leaves two live
        // TripService rows for this stay — the prior one is removed first.
        // This is demo/config persistence, not a real booking or payment
        // record, so replace-on-reconfirm is safe.
        if (updatedStay.backendId) {
          await deleteHotelService(backendTripId, updatedStay.backendId, authedFetch);
        }
        const created = await createHotelService(backendTripId, updatedStay, authedFetch);
        updatedStay = { ...updatedStay, backendId: created.id };
      } catch (err) {
        setSubmitting(false);
        setSyncError(
          err instanceof ApiError
            ? err.message
            : "Could not save this hotel selection. Please try again."
        );
        // Never mark the stay as booked locally when the backend rejected
        // it — the organizer's in-progress selection (`pending`) is left
        // untouched so they can retry without re-picking the room.
        return;
      }
      setSubmitting(false);
    }

    const draft = getServicesDraft();
    const next = draft.hotel.stays.map((s) =>
      s.destinationId === destinationId ? updatedStay : s
    );
    const nextPending = next.find((s) => s.status === "pending");
    saveServicesDraft({
      ...draft,
      hotel: {
        ...draft.hotel,
        stays: next,
        pending: null,
        configured: next.every((s) => s.status !== "pending"),
      },
    });
    router.push(
      nextPending
        ? `/trips/create/services/hotel${templateQuery}`
        : `/trips/create/services/hotel/summary${templateQuery}`
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-10">
      <HotelContextHeader
        backHref={`/trips/create/services/hotel/${destinationId}/${pending.hotel.id}/rooms${templateQuery}`}
        backLabel="Back to rooms"
        eyebrow="Select Hotels · Confirm"
        stay={{
          destinationName: stay.destinationName,
          // Mirrors the check-in/check-out cards below: once the organizer
          // accepts an updated date range, every date shown on this screen
          // reflects what's actually about to be submitted, not the stale
          // stored values.
          checkIn: effectiveCheckIn,
          checkOut: effectiveCheckOut,
          nights: effectiveNights,
          estimated: scheduleMeta?.estimated,
          conflict: scheduleMeta?.conflict,
        }}
      />

      <div>
        <p className="font-body text-xs font-semibold uppercase tracking-wide text-orange">Hotel cost confirmation</p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-navy">{pending.hotel.name}</h1>
        <p className="mt-0.5 font-body text-sm text-text-grey">{stay.destinationName}</p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-5">
          <div className="relative h-48 w-full overflow-hidden rounded-2xl">
            <Image src={pending.hotel.imageUrl} alt={pending.hotel.name} fill sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover" />
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-2xl border border-navy/10 p-5 sm:grid-cols-4">
            <div>
              <p className="font-body text-xs uppercase tracking-wide text-text-grey">Check-in</p>
              <p className="font-body text-sm font-semibold text-navy">{new Date(effectiveCheckIn).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}</p>
            </div>
            <div>
              <p className="font-body text-xs uppercase tracking-wide text-text-grey">Check-out</p>
              <p className="font-body text-sm font-semibold text-navy">{new Date(effectiveCheckOut).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}</p>
            </div>
            <div>
              <p className="font-body text-xs uppercase tracking-wide text-text-grey">Rooms</p>
              <p className="font-body text-sm font-semibold text-navy">{roomCount}</p>
            </div>
            <div>
              <p className="font-body text-xs uppercase tracking-wide text-text-grey">Guests covered</p>
              <p className="font-body text-sm font-semibold text-navy">{guestsCovered}</p>
            </div>
          </div>

          <div>
            <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Rooms</p>
            <div className="mt-2 flex flex-col gap-2">
              {pending.rooms.map((r) => (
                <div key={r.roomId} className="flex items-center justify-between rounded-xl bg-navy/[0.03] px-4 py-3">
                  <p className="font-body text-sm text-navy">
                    {r.quantity} &times; {r.roomName}
                  </p>
                  <p className="font-body text-sm font-semibold text-navy">{formatCurrency(r.pricePerNight * r.quantity)}/night</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-8 lg:h-fit">
          <div className="rounded-2xl border border-navy/10 bg-white p-5">
            <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Fare breakdown</p>
            <div className="mt-3 flex flex-col gap-2 font-body text-sm text-navy">
              <div className="flex items-center justify-between">
                <span className="text-text-grey">Room charges</span>
                <span className="font-medium">{formatCurrency(pricing.roomCharges)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-grey">Taxes &amp; fees</span>
                <span className="font-medium">{formatCurrency(pricing.taxesAndFees)}</span>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-navy/10 pt-3">
              <span className="font-body text-sm font-semibold text-navy">Total</span>
              <span className="font-heading text-xl font-bold text-navy">{formatCurrency(pricing.total)}</span>
            </div>

            {syncError && (
              <div className="mt-4">
                <FormError message={syncError} />
              </div>
            )}

            {scheduleLoading && (
              <p className="mt-4 font-body text-xs text-text-grey">Checking the latest trip schedule&hellip;</p>
            )}

            {!scheduleLoading && scheduleUnavailable && (
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-navy/[0.04] px-4 py-3">
                <AlertTriangle size={14} className="mt-0.5 shrink-0 text-text-grey" />
                <p className="font-body text-sm text-text-grey">
                  We couldn&rsquo;t verify this stay&rsquo;s dates against your current trip schedule right now, so booking is
                  paused rather than risk saving the wrong dates. Go back and reopen this step to try again.
                </p>
              </div>
            )}

            {needsReview && (
              <div className="mt-4 flex flex-col gap-2 rounded-xl bg-orange/10 px-4 py-3">
                <p className="flex items-center gap-1.5 font-body text-sm font-semibold text-orange">
                  <AlertTriangle size={14} /> Your trip schedule has changed
                </p>
                <p className="font-body text-sm text-navy/80">
                  You selected dates for {formatStayDate(stay.checkIn)} &ndash; {formatStayDate(stay.checkOut)}, but your trip
                  now schedules this stay for {formatStayDate(scheduledEntry!.checkIn)} &ndash; {formatStayDate(scheduledEntry!.checkOut)}
                  {scheduledEntry!.estimated ? " (estimated)" : ""}. Review the updated dates before continuing.
                </p>
                <button
                  type="button"
                  onClick={() => setDatesAccepted(true)}
                  className="mt-1 w-fit rounded-full border border-orange px-4 py-2 font-body text-sm font-semibold text-orange transition-colors hover:bg-orange/10"
                >
                  Use updated dates and continue
                </button>
              </div>
            )}

            <motion.button
              type="button"
              whileHover={canSubmit ? { y: -1 } : undefined}
              whileTap={canSubmit ? { scale: 0.98 } : undefined}
              onClick={handleAddToTrip}
              disabled={submitting || !canSubmit}
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full bg-orange px-6 py-3 font-body text-sm font-semibold text-white transition-colors hover:bg-orange/90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Check size={15} />{" "}
              {submitting ? "Saving..." : `Add to Trip — ${formatCurrency(pricing.total)}`}
            </motion.button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => router.push(`/trips/create/services/hotel/${destinationId}/${pending.hotel.id}/rooms${templateQuery}`)}
              className="mt-2 flex w-full items-center justify-center gap-1 font-body text-sm font-medium text-navy underline underline-offset-2 transition-colors hover:text-orange disabled:cursor-not-allowed disabled:opacity-40"
            >
              Choose a Different Room <ArrowRight size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
