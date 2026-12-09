"use client";

import { ReactNode, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

interface CollapsibleSectionProps {
  title: string;
  icon?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}

/**
 * Phase 5 (Field Ops redesign) — a shared collapsible accordion used by
 * the Trip Detail dialog's reference sections (transport, accommodation,
 * emergency contacts, instructions, itinerary) and the Incidents page's
 * resolved-incident archive. Purely presentational: it owns only its own
 * open/closed state, never any trip, incident, or verification data.
 */
export function CollapsibleSection({ title, icon, defaultOpen = false, children }: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="overflow-hidden rounded-xl border border-navy/10">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-navy/[0.02]"
      >
        <span className="flex items-center gap-2 font-body text-sm font-semibold text-navy">
          {icon}
          {title}
        </span>
        <ChevronDown size={16} className={cn("shrink-0 text-navy/40 transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="border-t border-navy/10 px-4 py-3.5">{children}</div>}
    </div>
  );
}
