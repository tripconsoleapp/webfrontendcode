"use client";

import { ReactNode } from "react";
import { CoordinatorSidebar } from "@/components/layout/coordinator/coordinator-sidebar";
import { CoordinatorTopbar } from "@/components/layout/coordinator/coordinator-topbar";

/**
 * Coordinator's shared layout — the sibling of
 * components/layout/operator/operator-shell.tsx, not a replacement of it.
 *
 * Deliberately NOT wrapped in <RequireAuth>, for the same reason Operator's
 * shell isn't: this demo build's only real session is the single
 * hardcoded Organizer identity (lib/demo-backend.ts) — there is no real
 * Coordinator session for a role-aware guard to check. Every Coordinator
 * page instead gates on its own sessionStorage record via
 * lib/use-coordinator-onboarding-state.ts.
 */
export function CoordinatorShell({ title, coordinatorName, children }: { title: string; coordinatorName: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
      <CoordinatorSidebar />
      <div className="min-h-screen px-6 pb-10 pt-20 lg:ml-60 lg:px-10 lg:pt-8 xl:px-14 xl:pb-12">
        <CoordinatorTopbar title={title} coordinatorName={coordinatorName} />
        <main className="mt-6">{children}</main>
      </div>
    </div>
  );
}
