import { LucideIcon } from "lucide-react";

/** Shared placeholder for Operator routes not yet built in this phase
 *  (My Listings, Add Listing, Assigned Bookings, Profile) — rendered
 *  inside the real OperatorShell so navigation stays usable, instead of
 *  the earlier bare full-screen placeholder. */
export function OperatorPlaceholder({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-navy/10 bg-navy/[0.02] px-6 py-20 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">
        <Icon size={26} />
      </span>
      <h2 className="font-heading text-xl font-semibold text-navy">{title}</h2>
      <p className="max-w-sm font-body text-sm text-text-grey">{description}</p>
      <span className="rounded-full bg-orange/10 px-3 py-1 font-body text-xs font-semibold uppercase tracking-wide text-orange">
        Coming in a later phase
      </span>
    </div>
  );
}
