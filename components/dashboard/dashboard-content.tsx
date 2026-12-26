"use client";

import { useSearchParams } from "next/navigation";
import { EmptyDashboard } from "@/components/dashboard/empty-dashboard";
import { ActiveDashboard } from "@/components/dashboard/active-dashboard";
import { useAuth } from "@/lib/auth-context";
import { getInitials } from "@/lib/mock-user";
import { getTripsForUser } from "@/lib/plan/trips";

/** Reads the logged-in user's own trips — see lib/plan/trips.ts, which
 *  combines the /plan draft and the booking request service layer. The
 *  `?demo=1` escape hatch shows the fixed MOCK_TRIPS dataset for
 *  presentations; without it, a brand-new account always starts empty and
 *  never sees another account's (or the old hardcoded demo's) trips. */
export function DashboardContent() {
  const { status, user, profile } = useAuth();
  const searchParams = useSearchParams();
  const demo = searchParams.get("demo") === "1";

  // RequireAuth (app-shell.tsx) only renders this once status is
  // "authenticated", but the profile fetch that follows login is a
  // separate async step — guard against the brief window where `user` is
  // set but `profile` hasn't arrived yet.
  if (status !== "authenticated" || !user) return null;

  const displayName = profile?.contactPerson || profile?.displayName || null;
  const firstName = displayName ? displayName.split(" ")[0] : "there";
  const avatarInitials = displayName ? getInitials(displayName) : getInitials(user.userId);

  const trips = getTripsForUser(user, { demo });

  return trips.length === 0 ? (
    <EmptyDashboard name={firstName} avatarInitials={avatarInitials} />
  ) : (
    <ActiveDashboard name={firstName} avatarInitials={avatarInitials} trips={trips} />
  );
}
