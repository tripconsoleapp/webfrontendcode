import { AlertTriangle } from "lucide-react";

export function SubmittedTripsError({ onRetry }: { onRetry: () => void }) {
  return (
    <p role="alert" className="flex flex-wrap items-center gap-2 rounded-xl bg-orange/10 px-4 py-3 font-body text-sm text-navy">
      <AlertTriangle size={15} className="shrink-0 text-orange" />
      Your submitted trips couldn&rsquo;t be loaded.
      <button type="button" onClick={onRetry} className="font-semibold text-orange underline underline-offset-2">
        Try again
      </button>
    </p>
  );
}
