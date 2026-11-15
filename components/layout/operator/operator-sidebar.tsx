"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ClipboardCheck, LayoutDashboard, ListChecks, Menu, PlusCircle, ShieldCheck, User, X } from "lucide-react";
import { cn } from "@/lib/cn";

const NAV_ITEMS = [
  { href: "/operator/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/operator/listings", label: "My Listings", icon: ListChecks },
  { href: "/operator/listings/add", label: "Add Listing", icon: PlusCircle },
  { href: "/operator/bookings", label: "Assigned Bookings", icon: ClipboardCheck },
  { href: "/operator/profile", label: "Profile", icon: User },
  // Added last, Phase 7 — every existing item keeps its exact prior
  // position so this doesn't shift anything already there.
  { href: "/operator/verification", label: "Verification", icon: ShieldCheck },
];

function NavLinks({ pathname, onNavigate }: { pathname: string | null; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        // "Add Listing" is a sub-path of "My Listings" (/operator/listings/add
        // vs /operator/listings) — an exact match (rather than startsWith)
        // keeps both items from lighting up together on that one route.
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-3 font-body text-base font-medium transition-all duration-200",
              active
                ? "bg-orange text-white shadow-sm shadow-orange/30"
                : "text-white/70 hover:translate-x-0.5 hover:bg-white/5 hover:text-white"
            )}
          >
            <Icon size={18} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Operator's own sidebar — a sibling of components/layout/sidebar.tsx
 *  (the Organizer one), not a modification of it. Same fixed-240px-desktop
 *  / off-canvas-mobile-drawer structure and navy styling, with Operator's
 *  own nav items, since the two role shells have genuinely different
 *  navigation and nothing to gain from forcing one shared component yet. */
export function OperatorSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between bg-navy px-4 lg:hidden">
        <Link href="/operator/dashboard" className="font-heading text-base font-bold text-white">
          TripConsole
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-white"
        >
          <Menu size={20} />
        </button>
      </header>

      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col bg-navy py-6 lg:flex">
        <Link href="/operator/dashboard" className="px-6 pb-1 font-heading text-base font-bold text-white">
          TripConsole
        </Link>
        <p className="px-6 pb-7 font-body text-[11px] font-semibold uppercase tracking-wide text-white/40">
          Operator
        </p>
        <NavLinks pathname={pathname} />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close navigation" onClick={() => setOpen(false)} className="absolute inset-0 bg-navy/60 backdrop-blur-sm" />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[80vw] flex-col bg-navy py-6 shadow-2xl">
            <div className="flex items-center justify-between px-6 pb-1">
              <span className="font-heading text-base font-bold text-white">TripConsole</span>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close navigation" className="flex h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <p className="px-6 pb-7 font-body text-[11px] font-semibold uppercase tracking-wide text-white/40">
              Operator
            </p>
            <NavLinks pathname={pathname} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}
