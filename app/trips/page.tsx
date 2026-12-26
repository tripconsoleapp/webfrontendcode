"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { TripsView } from "@/components/trips/trips-view";
import { useAuth } from "@/lib/auth-context";
import { getTripsForUser } from "@/lib/plan/trips";
import { useSubmittedTrips } from "@/lib/submitted-trips";

function TripsPageContent() {
  const { status, user } = useAuth();
  const searchParams = useSearchParams();
  const demo = searchParams.get("demo") === "1";
  // See lib/plan/trips.ts — the same per-account source the dashboard
  // reads from, so My Trips never shows another account's trips either.
  const submitted = useSubmittedTrips(!demo);
  const trips = status === "authenticated" && user ? [...getTripsForUser(user, { demo }), ...submitted.rows] : [];

  return <TripsView trips={trips} loading={submitted.loading} onRetry={submitted.failed ? submitted.retry : undefined} />;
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
