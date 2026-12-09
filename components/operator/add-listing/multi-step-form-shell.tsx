"use client";

import { FormEvent, ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StepProgress } from "@/components/operator/add-listing/step-progress";
import { useLeaveGuard } from "@/components/operator/add-listing/use-leave-guard";

interface MultiStepFormShellProps {
  /** Content step titles plus a final "Review & Submit" entry — the whole
   *  track StepProgress draws. */
  stepTitles: string[];
  currentStep: number;
  onChangeCategory: () => void;
  onCancel: () => void;
  onBack: () => void;
  onNext: () => void;
  onSubmit: (e: FormEvent) => void;
  isDirty: boolean;
  submitting: boolean;
  children: ReactNode;
}

/**
 * Phase 3 (Operator Business Console redesign) — replaces
 * AddListingFormShell's single long scroll with a real multi-step wizard:
 * one FormSection's worth of fields on screen at a time, a progress
 * indicator, and Back/Continue, ending on a Review & Submit step. Shared
 * by all three category forms so the step/validation/leave-guard
 * machinery is written once.
 *
 * This component owns no validation itself — `onNext` is the host form's
 * own per-step validator (it decides whether to advance), and `onSubmit`
 * is the host form's EXISTING full-validation submit handler, called only
 * from the final Review step. No validation rule is weakened: the same
 * `validate()` a host form had before this phase still runs in full
 * before anything is actually submitted.
 */
export function MultiStepFormShell({
  stepTitles,
  currentStep,
  onChangeCategory,
  onCancel,
  onBack,
  onNext,
  onSubmit,
  isDirty,
  submitting,
  children,
}: MultiStepFormShellProps) {
  const { confirmOpen, guardedLeave, confirmLeave, cancelLeave } = useLeaveGuard(isDirty);
  const isReviewStep = currentStep === stepTitles.length - 1;
  const isFirstStep = currentStep === 0;

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (isReviewStep) onSubmit(e);
    else onNext();
  }

  return (
    <form onSubmit={handleFormSubmit} noValidate className="flex flex-col gap-5">
      <button
        type="button"
        onClick={() => guardedLeave(onChangeCategory)}
        className="inline-flex w-fit items-center gap-1.5 font-body text-sm font-medium text-navy/70 transition-colors hover:text-navy"
      >
        <ArrowLeft size={14} /> Change Category
      </button>

      <StepProgress stepTitles={stepTitles} currentIndex={currentStep} />

      {children}

      <div className="flex flex-col-reverse gap-3 pb-2 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => guardedLeave(onCancel)}
          className="rounded-full border border-navy/15 px-6 py-3 font-body text-sm font-medium text-navy transition-colors hover:bg-navy/5"
        >
          Cancel
        </button>
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          {!isFirstStep && (
            <button
              type="button"
              onClick={onBack}
              className="rounded-full border border-navy/15 px-6 py-3 font-body text-sm font-medium text-navy transition-colors hover:bg-navy/5"
            >
              Back
            </button>
          )}
          <Button type="submit" variant="accent" disabled={submitting}>
            {isReviewStep ? (submitting ? "Submitting..." : "Submit Listing") : "Continue"}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Discard this listing?"
        description="Your changes haven't been saved. If you leave now, they'll be lost."
        confirmLabel="Discard"
        destructive
        onConfirm={confirmLeave}
        onCancel={cancelLeave}
      />
    </form>
  );
}
