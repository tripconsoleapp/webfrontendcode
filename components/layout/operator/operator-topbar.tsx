"use client";

import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { getInitials } from "@/lib/mock-user";

/** Shared top bar for every Operator page: page title/breadcrumb on the
 *  left, notifications + business identity on the right. The bell opens a
 *  small empty-state popover instead of linking to a notifications page —
 *  there is no Operator notifications feature yet (out of scope for this
 *  phase), and linking it to a route that doesn't exist would just be a
 *  dead link. */
export function OperatorTopbar({ title, businessName }: { title: string; businessName: string }) {
  const [notifOpen, setNotifOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notifOpen) return;
    function onPointerDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setNotifOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [notifOpen]);

  const initials = businessName ? getInitials(businessName) : "OP";

  return (
    <div className="flex items-center justify-between gap-4 border-b border-navy/10 pb-5">
      <h1 className="font-heading text-xl font-bold text-navy sm:text-2xl">{title}</h1>

      <div className="flex items-center gap-4">
        <div ref={ref} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className="flex h-9 w-9 items-center justify-center rounded-full text-navy/70 transition-colors hover:bg-navy/5 hover:text-navy"
          >
            <Bell size={18} />
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-full z-20 mt-2 w-64 rounded-xl border border-navy/10 bg-white p-4 shadow-xl">
              <p className="font-body text-sm text-text-grey">No notifications yet.</p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-semibold text-white">
            {initials}
          </span>
          <span className="hidden font-body text-sm font-medium text-navy sm:inline">
            {businessName || "Your Business"}
          </span>
        </div>
      </div>
    </div>
  );
}
