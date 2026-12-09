import Link from "next/link";
import { CalendarClock, ListChecks, PlusCircle, ShieldCheck } from "lucide-react";

const ACTIONS = [
  { href: "/operator/listings/add", icon: PlusCircle, label: "Add Listing" },
  { href: "/operator/listings", icon: ListChecks, label: "My Listings" },
  { href: "/operator/bookings", icon: CalendarClock, label: "Assigned Bookings" },
  { href: "/operator/verification", icon: ShieldCheck, label: "Verification" },
];

/** Phase 2 (Operator Business Console redesign) — "clear shortcuts to
 *  important actions," every one of them an existing route already in the
 *  sidebar. This is a second, faster entry point on the dashboard itself,
 *  not a new capability. */
export function QuickActions() {
  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-6" style={{ boxShadow: "var(--tc-shadow-card)" }}>
      <h3 className="font-heading text-lg font-semibold text-navy">Quick Actions</h3>
      <div className="mt-4 flex flex-col gap-1.5">
        {ACTIONS.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-body text-sm font-medium text-navy transition-colors hover:bg-navy/5"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy/5 text-navy">
              <action.icon size={15} />
            </span>
            {action.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
