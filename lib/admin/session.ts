"use client";

/**
 * Admin Panel — admin session.
 *
 * Two modes, chosen at build time by NEXT_PUBLIC_DEMO_MODE:
 * - Demo mode: sign-in picks one of the fixed demo admin accounts below, one
 *   per role plus one that holds two roles, so every permission combination
 *   can be tried. Everything stays in this browser.
 * - Backend mode: sign-in with email and password against the backend
 *   (lib/admin/backend-client.ts). The backend has a single ADMIN role, so a
 *   backend admin gets every admin-panel permission (Super Admin).
 *
 * TODO(backend): a second factor for admin sign-in, and finer admin roles in
 * the backend so they can map onto the panel's roles.
 */

import { useCallback } from "react";
import { createBrowserStore, useIsClient } from "./browser-store";
import { DEMO_MODE } from "@/lib/demo-backend";
import { appendAuditEntry } from "./audit-log";
import { adminSignOutFromBackend, adminTokenStore } from "./backend-client";
import type { AdminRole } from "./roles";

/** The admin panel works in both modes; this tells pages which one. */
export const ADMIN_BACKEND_MODE = !DEMO_MODE;

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  roles: AdminRole[];
}

export type AdminSession = AdminAccount;

export const DEMO_ADMIN_ACCOUNTS: AdminAccount[] = [
  { id: "demo-admin-super", name: "Super Admin (Demo)", email: "super@admin.tripconsole.local", roles: ["SUPER_ADMIN"] },
  { id: "demo-admin-ops", name: "Operations Admin (Demo)", email: "ops@admin.tripconsole.local", roles: ["OPERATIONS_ADMIN"] },
  { id: "demo-admin-content", name: "Content Admin (Demo)", email: "content@admin.tripconsole.local", roles: ["CONTENT_ADMIN"] },
  { id: "demo-admin-provider", name: "Provider Manager (Demo)", email: "providers@admin.tripconsole.local", roles: ["PROVIDER_MANAGER"] },
  { id: "demo-admin-finance", name: "Finance Admin (Demo)", email: "finance@admin.tripconsole.local", roles: ["FINANCE_ADMIN"] },
  { id: "demo-admin-support", name: "Support Admin (Demo)", email: "support@admin.tripconsole.local", roles: ["SUPPORT_ADMIN"] },
  {
    id: "demo-admin-ops-support",
    name: "Ops + Support Admin (Demo)",
    email: "ops-support@admin.tripconsole.local",
    roles: ["OPERATIONS_ADMIN", "SUPPORT_ADMIN"],
  },
];

const demoStore = createBrowserStore<{ id: string } | null>({ key: "tripconsole:admin-session", storage: "session", fallback: null });

/** Re-resolves the stored id against the account list, so a stale stored
 *  copy can never carry roles the account doesn't have. */
function resolveDemo(stored: { id: string } | null): AdminSession | null {
  if (ADMIN_BACKEND_MODE || !stored) return null;
  return DEMO_ADMIN_ACCOUNTS.find((a) => a.id === stored.id) ?? null;
}

function resolveBackend(stored: ReturnType<typeof adminTokenStore.get>): AdminSession | null {
  if (!ADMIN_BACKEND_MODE || !stored) return null;
  return { id: stored.userId, name: stored.email, email: stored.email, roles: ["SUPER_ADMIN"] };
}

export function signInDemoAdmin(accountId: string): AdminSession | null {
  if (ADMIN_BACKEND_MODE) return null;
  const account = DEMO_ADMIN_ACCOUNTS.find((a) => a.id === accountId);
  if (!account) return null;
  demoStore.set({ id: account.id });
  appendAuditEntry({ actorId: account.id, actorName: account.name, actorRoles: account.roles, action: "auth.sign_in" });
  return account;
}

export function signOutAdmin(session: AdminSession) {
  if (ADMIN_BACKEND_MODE) {
    // The backend records the sign-out in its own audit log.
    void adminSignOutFromBackend();
    return;
  }
  appendAuditEntry({ actorId: session.id, actorName: session.name, actorRoles: session.roles, action: "auth.sign_out" });
  demoStore.set(null);
}

export function useAdminSession() {
  const demo = resolveDemo(demoStore.useValue());
  const backend = resolveBackend(adminTokenStore.useValue());
  const session = ADMIN_BACKEND_MODE ? backend : demo;
  const loaded = useIsClient();
  const signOut = useCallback(() => {
    if (session) signOutAdmin(session);
  }, [session]);
  return { session, loaded, signOut };
}
