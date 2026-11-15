"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Info, Phone, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DemoOtpChallenge, OtpVerifyResult } from "@/lib/coordinator-onboarding";

const RESEND_COOLDOWN_SECONDS = 20;

interface PhoneVerificationStepProps {
  phone: string;
  otp: DemoOtpChallenge | null;
  phoneVerified: boolean;
  onSendOtp: () => void;
  onVerify: (code: string) => OtpVerifyResult;
  onVerified: () => void;
}

/**
 * Adapted from components/onboarding/operator/phone-verification-step.tsx
 * (same demo-OTP UX: resend cooldown, inline errors, the code shown on
 * screen rather than hidden) rather than imported directly — this owns
 * its own Coordinator-specific copy ("before we can verify you as a
 * Coordinator", not Operator's listing-review wording) and reads types
 * from lib/coordinator-onboarding.ts, not lib/operator-onboarding.ts, so
 * the two onboarding flows never share a cross-module dependency.
 */
export function PhoneVerificationStep({ phone, otp, phoneVerified, onSendOtp, onVerify, onVerified }: PhoneVerificationStepProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [justVerified, setJustVerified] = useState(phoneVerified);
  const [cooldown, setCooldown] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  function startCooldown() {
    setCooldown(RESEND_COOLDOWN_SECONDS);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCooldown((c) => {
        if (c <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  }

  function handleSend() {
    setError(null);
    setCode("");
    onSendOtp();
    startCooldown();
  }

  function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (code.trim().length !== 6) {
      setError("Enter the 6-digit code.");
      return;
    }
    const result = onVerify(code);
    if (result === "verified") {
      setError(null);
      setJustVerified(true);
    } else if (result === "expired") {
      setError("This code has expired. Send a new one.");
    } else {
      setError("Incorrect code. Please try again.");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[2.5rem] font-heading font-semibold leading-[1.02] text-navy">
          Verify your phone
        </h1>
        <p className="mt-2 font-body text-base text-text-grey">
          One quick check before we can confirm you as a Coordinator.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-orange/30 bg-orange/5 px-4 py-3">
        <Info size={16} className="mt-0.5 shrink-0 text-orange" />
        <p className="font-body text-sm text-navy/80">
          <span className="font-semibold">Demo verification.</span> This build has no real SMS
          provider connected — no text message is actually sent. The code is shown below so you
          can test the flow.
        </p>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3 font-body text-sm text-navy">
        <Phone size={16} className="shrink-0 text-navy/50" />
        +91 {phone || "—"}
      </div>

      {justVerified ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-mint/50 bg-mint/15 px-4 py-3">
          <CheckCircle2 size={18} className="shrink-0 text-navy" />
          <p className="font-body text-sm font-medium text-navy">Phone number verified.</p>
        </div>
      ) : (
        <>
          {!otp ? (
            <Button type="button" variant="accent" size="lg" className="w-full" onClick={handleSend}>
              Send OTP
            </Button>
          ) : (
            <form onSubmit={handleVerify} className="flex flex-col gap-4">
              <div className="rounded-xl border border-mint/50 bg-mint/10 px-4 py-3">
                <p className="font-body text-xs font-semibold uppercase tracking-wide text-navy/60">Demo OTP</p>
                <p className="mt-1 font-heading text-2xl font-bold tracking-[0.3em] text-navy">{otp.code}</p>
              </div>

              <Input
                label="Enter OTP"
                inputMode="numeric"
                placeholder="6-digit code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                error={error ?? undefined}
                leftElement={<ShieldCheck size={18} />}
              />

              <Button type="submit" variant="accent" size="lg" className="w-full">
                Verify
              </Button>

              <button
                type="button"
                onClick={handleSend}
                disabled={cooldown > 0}
                className="self-center font-body text-sm font-medium text-navy underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-text-grey disabled:no-underline"
              >
                {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
              </button>
            </form>
          )}
        </>
      )}

      {justVerified && (
        <Button type="button" variant="accent" size="lg" className="w-full" onClick={onVerified}>
          Continue
        </Button>
      )}
    </div>
  );
}
