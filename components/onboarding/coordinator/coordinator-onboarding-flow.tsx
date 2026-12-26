"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { StepBadge } from "@/components/onboarding/step-badge";
import { AccountSummary } from "@/components/onboarding/operator/account-summary";
import { PersonalInfoForm } from "@/components/onboarding/coordinator/personal-info-form";
import { PhoneVerificationStep } from "@/components/onboarding/coordinator/phone-verification-step";
import { WorkPreferencesForm } from "@/components/onboarding/coordinator/work-preferences-form";
import { ReviewStep } from "@/components/onboarding/coordinator/review-step";
import { OnboardingComplete } from "@/components/onboarding/coordinator/onboarding-complete";
import { getPendingSignup, clearPendingSignup } from "@/lib/pending-signup";
import {
  CoordinatorOnboardingState,
  CoordinatorPersonalInfo,
  CoordinatorWorkPreferences,
  getCoordinatorOnboarding,
  getOrCreateCoordinatorOnboarding,
  saveCoordinatorOnboarding,
  issueDemoOtp,
  verifyDemoOtp,
  completeCoordinatorOnboarding,
  sendCoordinatorInboxRequest,
} from "@/lib/coordinator-onboarding";

const STEP_INDEX: Record<CoordinatorOnboardingState["step"], number> = {
  personal: 1,
  phone: 2,
  preferences: 3,
  review: 4,
  complete: 5,
};

const STEP_LABEL: Record<CoordinatorOnboardingState["step"], string> = {
  personal: "Personal Information",
  phone: "Phone Verification",
  preferences: "Work Preferences",
  review: "Review & Complete",
  complete: "Complete",
};

/**
 * Orchestrates the 4-step Coordinator onboarding (Personal Info -> Phone
 * Verification -> Work Preferences -> Review) plus a final, unnumbered
 * completion screen — the same shape as
 * components/onboarding/operator/operator-onboarding-flow.tsx. A single
 * sessionStorage record (lib/coordinator-onboarding.ts) drives everything,
 * so refreshing mid-flow resumes exactly where the user left off instead
 * of restarting, and the Review step's "Edit" links just move `step`
 * backward without discarding anything already entered.
 */
export function CoordinatorOnboardingFlow() {
  const router = useRouter();
  const [state, setState] = useState<CoordinatorOnboardingState | null>(null);
  const [missingSignup, setMissingSignup] = useState(false);

  useEffect(() => {
    const existing = getCoordinatorOnboarding();
    if (existing) {
      setState(existing);
      return;
    }
    const pending = getPendingSignup();
    if (!pending) {
      setMissingSignup(true);
      return;
    }
    setState(getOrCreateCoordinatorOnboarding(pending.email, pending.phone));
  }, []);

  if (missingSignup) {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="font-body text-base text-text-grey">
          Your signup details expired. Please start again.
        </p>
        <button
          type="button"
          onClick={() => router.push("/signup")}
          className="font-body text-sm font-semibold text-orange underline underline-offset-2"
        >
          Back to Sign Up
        </button>
      </div>
    );
  }

  if (!state) {
    return <div className="h-64 animate-pulse rounded-2xl bg-navy/[0.04]" />;
  }

  function handlePersonalContinue(info: CoordinatorPersonalInfo) {
    const next: CoordinatorOnboardingState = { ...state!, personal: info, step: "phone" };
    saveCoordinatorOnboarding(next);
    setState(next);
  }

  function handleSendOtp() {
    const next = issueDemoOtp(state!, state!.personal.phone);
    setState(next);
  }

  function handleVerify(code: string) {
    const { state: next, result } = verifyDemoOtp(state!, code);
    setState(next);
    return result;
  }

  function handlePhoneVerified() {
    const next: CoordinatorOnboardingState = { ...state!, step: "preferences" };
    saveCoordinatorOnboarding(next);
    setState(next);
  }

  function handlePreferencesContinue(prefs: CoordinatorWorkPreferences) {
    const next: CoordinatorOnboardingState = { ...state!, preferences: prefs, step: "review" };
    saveCoordinatorOnboarding(next);
    setState(next);
  }

  function handleEditPersonal() {
    const next: CoordinatorOnboardingState = { ...state!, step: "personal" };
    saveCoordinatorOnboarding(next);
    setState(next);
  }

  function handleEditPreferences() {
    const next: CoordinatorOnboardingState = { ...state!, step: "preferences" };
    saveCoordinatorOnboarding(next);
    setState(next);
  }

  function handleComplete() {
    const next = completeCoordinatorOnboarding(state!);
    sendCoordinatorInboxRequest();
    clearPendingSignup();
    setState(next);
  }

  return (
    <div className="flex flex-col gap-6">
      {state.step !== "complete" && (
        <StepBadge step={STEP_INDEX[state.step]} total={4} label={STEP_LABEL[state.step]} />
      )}

      {state.step !== "complete" && state.accountEmail && <AccountSummary email={state.accountEmail} />}

      {state.step === "personal" && <PersonalInfoForm initial={state.personal} onContinue={handlePersonalContinue} />}

      {state.step === "phone" && (
        <PhoneVerificationStep
          phone={state.personal.phone}
          otp={state.otp}
          phoneVerified={state.phoneVerified}
          onSendOtp={handleSendOtp}
          onVerify={handleVerify}
          onVerified={handlePhoneVerified}
        />
      )}

      {state.step === "preferences" && (
        <WorkPreferencesForm initial={state.preferences} onContinue={handlePreferencesContinue} />
      )}

      {state.step === "review" && (
        <ReviewStep
          personal={state.personal}
          preferences={state.preferences}
          onEditPersonal={handleEditPersonal}
          onEditPreferences={handleEditPreferences}
          onComplete={handleComplete}
        />
      )}

      {state.step === "complete" && <OnboardingComplete fullName={state.personal.fullName} />}
    </div>
  );
}
