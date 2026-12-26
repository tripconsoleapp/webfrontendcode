"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { TripsView } from "@/components/trips/trips-view";
import { useAuth } from "@/lib/auth-context";
import { getTripsForUser } from "@/lib/plan/trips";

function TripsPageContent() {
  const { status, user } = useAuth();
  const searchParams = useSearchParams();
  const demo = searchParams.get("demo") === "1";
  // See lib/plan/trips.ts — the same per-account source the dashboard
  // reads from, so My Trips never shows another account's trips either.
  const trips = status === "authenticated" && user ? getTripsForUser(user, { demo }) : [];

  return <TripsView trips={trips} />;
}

export default function TripsPage() {
  return (
    <AppShell>
      <Suspense fallback={null}>
        <TripsPageContent />
      </Suspense>
    </AppShell>
  );
}
