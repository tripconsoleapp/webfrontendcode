"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, UserCog } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { OperatorShell } from "@/components/layout/operator/operator-shell";
import { useOperatorOnboardingState } from "@/lib/use-operator-onboarding-state";
import {
  OperatorBusinessInfo,
  OperatorOnboardingState,
  getFormalVerificationLevel,
  getProfileCompletion,
  updateOperatorBusinessInfo,
  OPERATOR_LADDER_STEPS,
  OPERATOR_LADDER_INDEX,
} from "@/lib/operator-onboarding";
import { VerificationCards } from "@/components/operator/verification-cards";
import { ProfileOverviewCard } from "@/components/operator/profile/profile-overview-card";
import { BusinessInfoCard, ContactInfoCard, BusinessCategoriesCard } from "@/components/operator/profile/profile-info-cards";
import { ProfileEditForm } from "@/components/operator/profile/profile-edit-form";
import { StatusUpdateBanner } from "@/components/operator/status-update-banner";
import { VerificationLadder } from "@/components/shared/verification-ladder";

export function ProfileContent() {
  const { state: onboardingState, loaded } = useOperatorOnboardingState();

  // Mirrors the pattern already used by bookings-content.tsx/listings-content.tsx:
  // the shared onboarding hook only ever reads once on mount, so the page
  // keeps its OWN copy of the record it's actually editing, seeded from the
  // hook once loaded, and updated locally (via the same lib write path) the
  // moment a save succeeds — no second source of truth, just a render-level
  // cache of the one persisted record.
  const [record, setRecord] = useState<OperatorOnboardingState | null>(null);
  const [editing, setEditing] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (loaded && onboardingState) setRecord(onboardingState);
  }, [loaded, onboardingState]);

  if (!loaded) {
    return <div className="mx-auto mt-24 h-64 w-full max-w-5xl animate-pulse rounded-2xl bg-navy/[0.04]" />;
  }

  if (!onboardingState) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
          <UserCog size={26} />
        </span>
        <h1 className="font-heading text-2xl font-semibold text-navy">No Operator account found</h1>
        <p className="max-w-sm font-body text-base text-text-grey">
          Complete Operator onboarding first to set up your business profile.
        </p>
        <Link href="/signup" className={buttonVariants({ variant: "accent" })}>
          Start Operator Onboarding
        </Link>
      </div>
    );
  }

  if (!record) {
    return (
      <OperatorShell title="Profile" businessName={onboardingState.business.businessName}>
        <div className="h-64 animate-pulse rounded-2xl bg-navy/[0.04]" />
      </OperatorShell>
    );
  }

  const { business } = record;
  const completion = getProfileCompletion(business);
  const formalLevel = getFormalVerificationLevel(record);

  function handleSave(next: OperatorBusinessInfo) {
    const updated = updateOperatorBusinessInfo(next);
    if (updated) setRecord(updated);
    setEditing(false);
    setSuccessMessage("Profile updated successfully.");
  }

  return (
    <OperatorShell title="Profile" businessName={business.businessName}>
      <div className="flex flex-col gap-6 pb-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-navy">Business Profile</h2>
            <p className="mt-1 font-body text-sm text-text-grey">
              Manage your business details, contact information, and categories.
            </p>
          </div>
          {!editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-2 rounded-full bg-orange px-5 py-2.5 font-body text-sm font-semibold text-white transition-colors hover:bg-orange/90"
            >
              <Pencil size={15} /> Edit Profile
            </button>
          )}
        </div>

        <StatusUpdateBanner message={successMessage} onDismiss={() => setSuccessMessage(null)} />

        <ProfileOverviewCard business={business} completion={completion} showVerificationLink={formalLevel === "unverified"} />

        {editing ? (
          <ProfileEditForm initial={business} onSave={handleSave} onCancel={() => setEditing(false)} />
        ) : (
          <>
            <BusinessInfoCard business={business} />
            <ContactInfoCard business={business} />
            <BusinessCategoriesCard business={business} />
          </>
        )}

        <div id="verification" className="flex scroll-mt-6 flex-col gap-4">
          <div>
            <h3 className="mb-1 font-heading text-lg font-semibold text-navy">Verification Summary</h3>
            <p className="font-body text-xs text-text-grey">
              Set by TripConsole admin review — these statuses can&rsquo;t be changed from this page.
            </p>
          </div>
          <VerificationLadder steps={OPERATOR_LADDER_STEPS} currentIndex={OPERATOR_LADDER_INDEX[formalLevel]} variant="operator" />
          <VerificationCards reviewStatus={record.verificationStatus} formalLevel={formalLevel} />
          <Link href="/operator/verification" className="self-start font-body text-sm font-semibold text-orange underline underline-offset-2">
            View full verification details
          </Link>
        </div>
      </div>
    </OperatorShell>
  );
}
