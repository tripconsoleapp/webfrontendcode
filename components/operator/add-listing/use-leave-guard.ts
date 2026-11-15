"use client";

import { useState } from "react";

/** Shared by all three Add Listing forms: wraps "Cancel" and "Change
 *  category" so either one, pressed while the form has unsaved changes,
 *  shows a confirmation before actually leaving (Task 6: "Display a
 *  confirmation before abandoning a form containing unsaved changes") —
 *  rather than three separate copies of the same open/confirm/cancel
 *  state machine. */
export function useLeaveGuard(isDirty: boolean) {
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  function guardedLeave(action: () => void) {
    if (isDirty) setPendingAction(() => action);
    else action();
  }

  function confirmLeave() {
    pendingAction?.();
    setPendingAction(null);
  }

  function cancelLeave() {
    setPendingAction(null);
  }

  return { confirmOpen: pendingAction !== null, guardedLeave, confirmLeave, cancelLeave };
}
