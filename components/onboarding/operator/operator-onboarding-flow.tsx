"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { StepBadge } from "@/components/onboarding/step-badge";
import { AccountSummary } from "@/components/onboarding/operator/account-summary";
import { BusinessInfoForm } from "@/components/onboarding/operator/business-info-form";
import { PhoneVerificationStep } from "@/components/onboarding/operator/phone-verification-step";
import { OnboardingComplete } from "@/components/onboarding/operator/onboarding-complete";
import { getPendingSignup, clearPendingSignup } from "@/lib/pending-signup";
import {
  OperatorOnboardingState,
  OperatorBusinessInfo,
  getOperatorOnboarding,
  getOrCreateOperatorOnboarding,
  saveOperatorOnboarding,
  issueDemoOtp,
  verifyDemoOtp,
  completeOperatorOnboarding,
} from "@/lib/operator-onboarding";
import { sendOperatorInboxRequest } from "@/lib/operator-verification-mock";

const STEP_INDEX: Record<OperatorOnboardingState["step"], number> = {
  business: 1,
  phone: 2,
  complete: 3,
};

const STEP_LABEL: Record<OperatorOnboardingState["step"], string> = {
  business: "Business Information",
  phone: "Phone Verification",
  complete: "Complete",
};

/** Orchestrates the 3-step Operator onboarding (Business Info → Phone
 *  Verification → Complete). A single piece of sessionStorage state (see
 *  lib/operator-onboarding.ts) drives everything, so refreshing this page
 *  at any point resumes exactly where the organizer-turned-operator left
 *  off instead of restarting. */
export function OperatorOnboardingFlow() {
  const router = useRouter();
  const [state, setState] = useState<OperatorOnboardingState | null>(null);
  const [missingSignup, setMissingSignup] = useState(false);

  useEffect(() => {
    // An onboarding record already in progress (e.g. this is a reload)
    // always takes priority — it's fine for pending-signup to be gone by
    // this point (it's cleared the moment onboarding completes).
    const existing = getOperatorOnboarding();
    if (existing) {
      setState(existing);
      return;
    }
    const pending = getPendingSignup();
    if (!pending) {
      setMissingSignup(true);
      return;
    }
    setState(getOrCreateOperatorOnboarding(pending.email, pending.phone));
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

  function handleBusinessContinue(info: OperatorBusinessInfo) {
    const next: OperatorOnboardingState = { ...state!, business: info, step: "phone" };
    saveOperatorOnboarding(next);
    setState(next);
  }

  function handleSendOtp() {
    const next = issueDemoOtp(state!, state!.business.businessPhone);
    setState(next);
  }

  function handleVerify(code: string) {
    const { state: next, result } = verifyDemoOtp(state!, code);
    setState(next);
    return result;
  }

  function handleVerified() {
    const next = completeOperatorOnboarding(state!);
    sendOperatorInboxRequest();
    clearPendingSignup();
    setState(next);
  }

  return (
    <div className="flex flex-col gap-6">
      {state.step !== "complete" && (
        <StepBadge step={STEP_INDEX[state.step]} total={3} label={STEP_LABEL[state.step]} />
      )}

      {state.step !== "complete" && <AccountSummary email={state.accountEmail} phone={state.accountPhone} />}

      {state.step === "business" && (
        <BusinessInfoForm initial={state.business} onContinue={handleBusinessContinue} />
      )}

      {state.step === "phone" && (
        <PhoneVerificationStep
          phone={state.business.businessPhone}
          otp={state.otp}
          phoneVerified={state.phoneVerified}
          onSendOtp={handleSendOtp}
          onVerify={handleVerify}
          onVerified={handleVerified}
        />
      )}

      {state.step === "complete" && (
        <OnboardingComplete businessName={state.business.businessName} status={state.verificationStatus} />
      )}
    </div>
  );
}
