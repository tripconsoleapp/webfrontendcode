"use client";

/**
 * The organizer's trips that were submitted to the backend, with what the
 * admin decided — as the rows the dashboard and My Trips already render.
 * The backend also keeps every trip someone started and never submitted;
 * those can't be reopened from a list yet (the builder keeps its state in
 * the browser tab), so they are left out.
 */
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { DEMO_MODE } from "@/lib/demo-backend";
import type { PlanTripGroupState, PlanTripRow } from "@/lib/plan/trips";

export interface SubmittedTripListItem {
  id: string;
  title: string;
  status: string;
  startDate: string;
  endDate: string;
  participantCount: number;
  staffCount?: number | null;
  /** When an admin last decided on the trip; null before that. */
  reviewedAt?: string | null;
}

/** Null for a trip that was never submitted. */
export function submittedTripState(trip: { status: string; reviewedAt?: unknown }): PlanTripGroupState | null {
  switch (trip.status) {
    case "DRAFT":
      return trip.reviewedAt ? "changes_requested" : null;
    case "UNDER_REVIEW":
      return "under_review";
    case "VERIFIED":
      return "approved";
    case "ADVANCE_PAID":
    case "COORDINATOR_ASSIGNED":
    case "READY":
    case "IN_PROGRESS":
      return "confirmed";
    case "COMPLETED":
      return "completed";
    case "CANCELLATION_REQUESTED":
      return "cancelled";
    case "CANCELLED":
      return trip.reviewedAt ? "cancelled" : null;
    default:
      return null;
  }
}

export function toSubmittedTripRow(trip: SubmittedTripListItem): PlanTripRow | null {
  const groupState = submittedTripState(trip);
  if (!groupState) return null;
  const href = `/trips/${trip.id}`;
  return {
    id: trip.id,
    kind: "submitted",
    groupState,
    title: trip.title,
    startDate: trip.startDate.slice(0, 10),
    endDate: trip.endDate.slice(0, 10),
    groupSize: trip.participantCount + (trip.staffCount ?? 0),
    amount: null,
    advanceAmount: null,
    advanceDueAt: null,
    href,
    actionLabel: groupState === "changes_requested" ? "See what to change" : "View status",
    actionHref: href,
  };
}

export interface SubmittedTripsState {
  loading: boolean;
  failed: boolean;
  rows: PlanTripRow[];
  retry: () => void;
}

/** Loads on mount and again whenever the window gets focus, so a decision
 *  made meanwhile shows up. Demo sessions have no backend: always empty. */
export function useSubmittedTrips(enabled = true): SubmittedTripsState {
  const { status, isDemoSession, authedFetch } = useAuth();
  const active = enabled && !DEMO_MODE && status === "authenticated" && !isDemoSession;
  const [result, setResult] = useState<{ rows: PlanTripRow[]; failed: boolean } | null>(null);
  const [reload, setReload] = useState(0);
  const retry = useCallback(() => setReload((n) => n + 1), []);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    authedFetch<SubmittedTripListItem[]>("/trips")
      .then((trips) => {
        if (!cancelled) setResult({ rows: trips.flatMap((t) => toSubmittedTripRow(t) ?? []), failed: false });
      })
      .catch(() => {
        // Keep what is already on screen.
        if (!cancelled) setResult((current) => ({ rows: current?.rows ?? [], failed: true }));
      });
    return () => {
      cancelled = true;
    };
  }, [active, authedFetch, reload]);

  useEffect(() => {
    if (!active) return;
    window.addEventListener("focus", retry);
    return () => window.removeEventListener("focus", retry);
  }, [active, retry]);

  return {
    loading: active && result === null,
    failed: active && Boolean(result?.failed),
    rows: active ? result?.rows ?? [] : [],
    retry,
  };
}
