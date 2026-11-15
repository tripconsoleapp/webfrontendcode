"use client";

import { FormEvent, ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useLeaveGuard } from "@/components/operator/add-listing/use-leave-guard";

interface AddListingFormShellProps {
  title: string;
  onChangeCategory: () => void;
  onCancel: () => void;
  onSubmit: (e: FormEvent) => void;
  isDirty: boolean;
  submitting: boolean;
  children: ReactNode;
}

/** The outer shell shared by all three category forms: the "Change
 *  Category" back-link, title, submit/cancel row, and the unsaved-changes
 *  confirmation gate (useLeaveGuard) — written once instead of three
 *  times so the leave-confirmation behavior can't drift between forms. */
export function AddListingFormShell({ title, onChangeCategory, onCancel, onSubmit, isDirty, submitting, children }: AddListingFormShellProps) {
  const { confirmOpen, guardedLeave, confirmLeave, cancelLeave } = useLeaveGuard(isDirty);

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <button
        type="button"
        onClick={() => guardedLeave(onChangeCategory)}
        className="inline-flex w-fit items-center gap-1.5 font-body text-sm font-medium text-navy/70 transition-colors hover:text-navy"
      >
        <ArrowLeft size={14} /> Change Category
      </button>

      <h2 className="font-heading text-xl font-bold text-navy sm:text-2xl">{title}</h2>

      {children}

      <div className="flex flex-col-reverse gap-3 pb-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => guardedLeave(onCancel)}
          className="rounded-full border border-navy/15 px-6 py-3 font-body text-sm font-medium text-navy transition-colors hover:bg-navy/5"
        >
          Cancel
        </button>
        <Button type="submit" variant="accent" disabled={submitting}>
          {submitting ? "Submitting..." : "Submit Listing"}
        </Button>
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
