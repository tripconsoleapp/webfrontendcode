"use client";

import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { TripsView } from "@/components/trips/trips-view";
import { useAuth } from "@/lib/auth-context";
import { getTripsForUser } from "@/lib/user-trips";

export default function TripsPage() {
  const { status, user } = useAuth();
  // See lib/user-trips.ts — the same per-account source the dashboard
  // reads from, so My Trips never shows another account's trips either.
  const trips = status === "authenticated" && user ? getTripsForUser(user) : [];

  return (
    <AppShell>
      <Suspense fallback={null}>
        <TripsView trips={trips} />
      </Suspense>
    </AppShell>
  );
}
