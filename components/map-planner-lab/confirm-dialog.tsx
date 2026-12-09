"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Map Planner Lab Phase 4 — a small, reusable confirmation modal.
 *  Used wherever an action can't be undone (starting a new trip, which
 *  also clears the saved draft) — never fires its action without an
 *  explicit click on the confirm button. */
export function ConfirmDialog({ title, description, confirmLabel, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-navy/40 px-4" role="presentation" onClick={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-sm rounded-2xl bg-white p-5"
        style={{ boxShadow: "var(--tc-shadow-raised)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange/10 text-orange">
            <AlertTriangle size={18} />
          </span>
          <div className="min-w-0">
            <h3 id="confirm-dialog-title" className="font-heading text-base font-semibold text-navy">
              {title}
            </h3>
            <p className="mt-1 font-body text-sm text-text-grey">{description}</p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" variant="accent" size="sm" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
