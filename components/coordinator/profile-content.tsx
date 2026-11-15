"use client";

import Link from "next/link";
import { CheckCircle2, Circle, GraduationCap, MapPin, Phone, ShieldCheck, User, UserCog } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CoordinatorShell } from "@/components/layout/coordinator/coordinator-shell";
import { useCoordinatorOnboardingState } from "@/lib/use-coordinator-onboarding-state";

const LEVEL_LABEL: Record<string, string> = {
  unverified: "Unverified",
  basic_verified: "Basic Verified",
  fully_verified: "Fully Verified",
};

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0 text-navy/40">{icon}</span>
      <div>
        <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{label}</p>
        <div className="font-body text-sm text-navy">{value}</div>
      </div>
    </div>
  );
}

/**
 * Read-only Profile view — Task 6 explicitly says not to build editing
 * yet, and to read from the SAME onboarding record every other
 * Coordinator page reads
 * (lib/use-coordinator-onboarding-state.ts -> `tripconsole:coordinator-onboarding`),
 * never a second, competing data source. Missing/invalid stored data is
 * handled by the same gate every other Coordinator page uses — the
 * underlying `isValidState` check in lib/coordinator-onboarding.ts
 * already refuses to return a malformed record, so a corrupted value in
 * sessionStorage surfaces here as the normal "no account found" recovery
 * state rather than a crash.
 */
export function ProfileContent() {
  const { state, loaded } = useCoordinatorOnboardingState();

  if (!loaded) {
    return <div className="mx-auto mt-24 h-64 w-full max-w-5xl animate-pulse rounded-2xl bg-navy/[0.04]" />;
  }

  if (!state || state.step !== "complete") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
          <UserCog size={26} />
        </span>
        <h1 className="font-heading text-2xl font-semibold text-navy">No Field Coordinator account found</h1>
        <p className="max-w-sm font-body text-base text-text-grey">
          Complete Field Coordinator onboarding first to see your profile.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Field Coordinator Onboarding
        </Link>
      </div>
    );
  }

  const { personal, phoneVerified, preferences, verificationStatus } = state;
  const allLanguages = [...preferences.languages, ...(preferences.otherLanguage ? [preferences.otherLanguage] : [])];

  return (
    <CoordinatorShell title="Profile" coordinatorName={personal.fullName}>
      <div className="flex flex-col gap-6 pb-10">
        <div>
          <h2 className="font-heading text-2xl font-bold text-navy">Your Profile</h2>
          <p className="mt-1 font-body text-sm text-text-grey">
            The information you provided during registration. Editing isn&rsquo;t available yet.
          </p>
        </div>

        <div className="rounded-2xl border border-navy/10 bg-white p-6">
          <h3 className="font-heading text-lg font-semibold text-navy">Personal Information</h3>
          <dl className="mt-4 flex flex-col gap-4">
            <Row icon={<User size={16} />} label="Full Name" value={personal.fullName} />
            <Row
              icon={<Phone size={16} />}
              label="Phone Number"
              value={
                <span className="flex items-center gap-1.5">
                  +91 {personal.phone}
                  {phoneVerified ? (
                    <CheckCircle2 size={14} className="text-navy" />
                  ) : (
                    <Circle size={14} className="text-navy/30" />
                  )}
                </span>
              }
            />
            <Row icon={<MapPin size={16} />} label="City" value={personal.city} />
          </dl>
        </div>

        <div className="rounded-2xl border border-navy/10 bg-white p-6">
          <h3 className="font-heading text-lg font-semibold text-navy">Work Preferences</h3>
          <dl className="mt-4 flex flex-col gap-4">
            <div>
              <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Languages Known</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {allLanguages.length > 0 ? (
                  allLanguages.map((lang) => (
                    <span key={lang} className="rounded-full bg-mint/30 px-2.5 py-0.5 font-body text-xs font-semibold text-navy">
                      {lang}
                    </span>
                  ))
                ) : (
                  <span className="font-body text-sm text-text-grey">Not set</span>
                )}
              </div>
            </div>
            <Row
              icon={<GraduationCap size={16} />}
              label="School-Trip Willingness"
              value={preferences.willingForSchoolTrips ? "Yes" : "No"}
            />
          </dl>
        </div>

        <div className="rounded-2xl border border-navy/10 bg-white p-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={18} className="text-navy/50" />
            <h3 className="font-heading text-lg font-semibold text-navy">Verification Status</h3>
          </div>
          <span className="mt-3 inline-flex w-fit items-center rounded-full bg-navy/10 px-3 py-1 font-body text-sm font-semibold text-navy">
            {LEVEL_LABEL[verificationStatus]}
          </span>
        </div>
      </div>
    </CoordinatorShell>
  );
}
