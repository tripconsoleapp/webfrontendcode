"use client";

import { ReactNode } from "react";
import { OperatorSidebar } from "@/components/layout/operator/operator-sidebar";
import { OperatorTopbar } from "@/components/layout/operator/operator-topbar";

/**
 * Operator's shared layout — the sibling of components/layout/app-shell.tsx
 * for the Organizer side, not a replacement of it.
 *
 * Deliberately NOT wrapped in <RequireAuth>: this demo build's only real
 * session is the single hardcoded Organizer identity (lib/demo-backend.ts)
 * — there is no Operator session for a role-aware guard to check. Gating
 * this behind RequireAuth today would either block every operator (no
 * Operator session can ever exist) or incorrectly gate it behind an
 * unrelated Organizer session. See the architecture audit's Section A/F —
 * real role-based auth is a backend-dependent follow-up, not something to
 * fake here.
 */
export function OperatorShell({ title, businessName, children }: { title: string; businessName: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
      <OperatorSidebar />
      <div className="min-h-screen px-6 pb-10 pt-20 lg:ml-60 lg:px-10 lg:pt-8 xl:px-14 xl:pb-12">
        <OperatorTopbar title={title} businessName={businessName} />
        <main className="mt-6">{children}</main>
      </div>
    </div>
  );
}
