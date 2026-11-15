"use client";

import { useSearchParams } from "next/navigation";
import { WalletView } from "@/components/wallet/wallet-view";
import { MOCK_TRANSACTIONS, Transaction } from "@/lib/mock-wallet";
import { useAuth } from "@/lib/auth-context";
import { getTripsForUser } from "@/lib/user-trips";

/** Same per-account source as the dashboard and My Trips (lib/user-trips.ts)
 *  — Wallet shows real transactions derived from this account's own paid
 *  trips, not the fixed demo ledger, unless ?demo=1 is set. There's no
 *  separate "trip list" UI here, so the only thing this module changes
 *  from the old hardcoded MOCK_TRANSACTIONS import is which trips those
 *  transactions are derived from. */
function transactionsFromTrips(trips: ReturnType<typeof getTripsForUser>): Transaction[] {
  return trips
    .filter((t) => t.status === "paid" || t.status === "complete")
    .map((t) => ({
      id: `txn-${t.id}`,
      tripId: t.id,
      tripName: t.name,
      date: t.endDate,
      amount: t.amountSettled ?? t.invoiceAmount ?? t.estimatedTotal ?? 0,
      status: "paid" as const,
    }));
}

export function WalletContent() {
  const { status, user } = useAuth();
  const searchParams = useSearchParams();
  const demo = searchParams.get("demo") === "1";

  if (demo) return <WalletView transactions={MOCK_TRANSACTIONS} />;

  const trips = status === "authenticated" && user ? getTripsForUser(user) : [];
  return <WalletView transactions={transactionsFromTrips(trips)} />;
}
