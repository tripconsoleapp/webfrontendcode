"use client";

import { useEffect } from "react";
import { CheckCircle2, X } from "lucide-react";

/** A simple auto-dismissing inline success banner — this app has no global
 *  toast system yet (checked before building one), so this is a small,
 *  self-contained confirmation used only after a booking status update,
 *  styled consistently with the mint/navy banners already used elsewhere
 *  (e.g. the pending-review banner in listing-detail-dialog.tsx). */
export function StatusUpdateBanner({ message, onDismiss }: { message: string | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDismiss, 3500);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message) return null;

  return (
    <div role="status" className="flex items-center justify-between gap-3 rounded-2xl border border-mint/50 bg-mint/20 px-4 py-3">
      <div className="flex items-center gap-2.5">
        <CheckCircle2 size={18} className="shrink-0 text-navy" />
        <p className="font-body text-sm font-medium text-navy">{message}</p>
      </div>
      <button type="button" onClick={onDismiss} aria-label="Dismiss" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-navy/50 hover:bg-navy/5 hover:text-navy">
        <X size={14} />
      </button>
    </div>
  );
}
