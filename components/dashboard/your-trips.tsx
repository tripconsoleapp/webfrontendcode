"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bus, Clock, Users } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { formatRupees } from "@/lib/plan/estimate";
import { getTripStats, groupTripRows, GROUP_STATE_LABELS, type PlanTripRow } from "@/lib/plan/trips";
import { getUpcomingMockTickets } from "@/lib/ksrtc-ticket-state";
import type { MockKsrtcTicket } from "@/lib/ksrtc-ticket-api";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateRange(start: string | null, end: string | null) {
  if (!start) return "Dates not set";
  if (!end || end === start) return formatDate(start);
  return `${formatDate(start)} – ${formatDate(end)}`;
}

/** Ticks every 30s so the "ready to pay" rows' 12-hour window stays
 *  visibly live without needing a page refresh. */
function Countdown({ dueAt }: { dueAt: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const msLeft = new Date(dueAt).getTime() - now;
  if (msLeft <= 0) {
    return <span className="flex items-center gap-1 text-destructive">Payment window closed</span>;
  }
  const totalMinutes = Math.floor(msLeft / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return (
    <span className="flex items-center gap-1 text-orange">
      <Clock size={11} /> {hours}h {minutes}m left to pay
    </span>
  );
}

function TripRowItem({ row }: { row: PlanTripRow }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-4">
      <Link href={row.href} className="group min-w-0 flex-1">
        <p className="font-serif text-base text-navy group-hover:underline">{row.title}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-body text-xs text-text-grey">
          <span>{formatDateRange(row.startDate, row.endDate)}</span>
          <span className="flex items-center gap-1">
            <Users size={11} /> {row.groupSize}
          </span>
          {row.groupState === "ready_to_pay" && row.advanceDueAt && <Countdown dueAt={row.advanceDueAt} />}
        </div>
      </Link>
      {row.amount !== null && (
        <span className="shrink-0 font-body text-sm font-medium text-navy tabular-nums">{formatRupees(row.amount)}</span>
      )}
      <Link
        href={row.actionHref}
        className="flex shrink-0 items-center gap-1 font-body text-sm font-semibold text-navy transition-colors hover:text-orange"
      >
        {row.actionLabel} <ArrowRight size={13} />
      </Link>
    </div>
  );
}

function TicketRow({ ticket }: { ticket: MockKsrtcTicket }) {
  return (
    <Link href={`/tickets/${ticket.id}`} className="group flex items-center gap-4 py-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy/5 text-navy">
        <Bus size={16} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-serif text-base text-navy group-hover:underline">
          {ticket.fromLabel} &rarr; {ticket.toLabel}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-body text-xs text-text-grey">
          <span>{formatDate(ticket.service.journeyDate)}</span>
          <span className="flex items-center gap-1">
            <Users size={11} /> {ticket.passengers.length}
          </span>
        </div>
      </div>
      <span className="shrink-0 font-body text-sm font-medium text-navy tabular-nums">{formatRupees(ticket.fare.totalAmount)}</span>
      <span className="flex shrink-0 items-center gap-1 font-body text-sm font-semibold text-navy transition-colors group-hover:text-orange">
        View Ticket <ArrowRight size={13} />
      </span>
    </Link>
  );
}

/** Your Trips — grouped by state (Draft, Waiting for partners, Ready to
 *  pay, Confirmed, Completed, Cancelled), only the states that actually
 *  have trips, each with its own count. Upcoming KSRTC tickets (a
 *  separate booking flow with no status of their own) get their own
 *  trailing section instead of being interleaved. */
export function YourTrips({ trips }: { trips: PlanTripRow[] }) {
  const [tickets] = useState<MockKsrtcTicket[]>(() => (typeof window === "undefined" ? [] : getUpcomingMockTickets()));

  const stats = getTripStats(trips);
  const groups = groupTripRows(trips);

  if (groups.length === 0 && tickets.length === 0) {
    return (
      <div>
        <p className="font-body text-xs font-semibold uppercase tracking-wide text-orange">Your journeys</p>
        <h2 className="mt-1.5 font-serif text-2xl text-navy">Your Trips</h2>

        <div className="mt-6 flex flex-col items-start gap-3 rounded-[20px] border border-navy/10 px-6 py-10">
          <p className="font-body text-sm text-text-grey">Your trips will appear here.</p>
          <Link href="/plan" className={buttonVariants({ variant: "accent", className: "rounded-xl" })}>
            Plan your first trip
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-orange">Your journeys</p>
          <h2 className="mt-1.5 font-serif text-2xl text-navy">Your Trips</h2>
        </div>
        <Link href="/trips" className="font-body text-sm font-medium text-navy underline underline-offset-4">
          View All &rarr;
        </Link>
      </div>

      {trips.length > 0 && (
        <p className="mt-3 font-body text-sm text-text-grey tabular-nums">
          {stats.total} {stats.total === 1 ? "trip" : "trips"} · {stats.upcoming} upcoming · {stats.pendingPayments}{" "}
          {stats.pendingPayments === 1 ? "pending payment" : "pending payments"}
        </p>
      )}

      {groups.map((group) => (
        <div key={group.state} className="mt-6">
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
            {GROUP_STATE_LABELS[group.state]} <span className="tabular-nums text-text-grey/70">({group.rows.length})</span>
          </p>
          <div className="mt-1 flex flex-col divide-y divide-navy/10 border-t border-navy/10">
            {group.rows.map((row) => (
              <TripRowItem key={row.id} row={row} />
            ))}
          </div>
        </div>
      ))}

      {tickets.length > 0 && (
        <div className="mt-6">
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
            Upcoming bus tickets <span className="tabular-nums text-text-grey/70">({tickets.length})</span>
          </p>
          <div className="mt-1 flex flex-col divide-y divide-navy/10 border-t border-navy/10">
            {tickets.map((ticket) => (
              <TicketRow key={ticket.id} ticket={ticket} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
