"use client";

import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { getInitials } from "@/lib/mock-user";

/** Shared top bar for every Coordinator page — mirrors
 *  components/layout/operator/operator-topbar.tsx's structure (page
 *  title/breadcrumb left, notifications + identity right). The bell opens
 *  the same kind of empty-state popover rather than linking anywhere —
 *  there is no Coordinator notifications feature yet (Task 7: "Do not
 *  claim that backend-connected notifications... exist"). */
export function CoordinatorTopbar({ title, coordinatorName }: { title: string; coordinatorName: string }) {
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

  const initials = coordinatorName ? getInitials(coordinatorName) : "FC";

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
            {coordinatorName || "Field Coordinator"}
          </span>
        </div>
      </div>
    </div>
  );
}
