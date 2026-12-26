"use client";

/**
 * Admin Panel — backend connection (used when demo mode is off).
 *
 * Admins sign in with the same /auth/login endpoint as everyone else; the
 * backend issues a token whose `role` claim must be ADMIN. Tokens live in
 * sessionStorage for this tab only, are sent on every admin request, and are
 * refreshed once via /auth/refresh when the backend answers 401.
 */

import { apiFetch, ApiError, type ApiFetchOptions } from "@/lib/api-client";
import { createBrowserStore } from "./browser-store";

interface StoredAdminTokens {
  userId: string;
  email: string;
  accessToken: string;
  refreshToken: string;
}

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export const adminTokenStore = createBrowserStore<StoredAdminTokens | null>({
  key: "tripconsole:admin-backend-session",
  storage: "session",
  fallback: null,
});

/** Reads the claims of a backend-issued JWT. Used only to read `sub` and
 *  `role` for display and routing; the backend verifies the signature on
 *  every request, so nothing here is trusted for access control. */
function readClaims(token: string): { sub?: string; role?: string } {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload.padEnd(payload.length + ((4 - (payload.length % 4)) % 4), "=")));
  } catch {
    return {};
  }
}

export async function adminSignInWithPassword(email: string, password: string): Promise<StoredAdminTokens> {
  const tokens = await apiFetch<AuthTokens>("/auth/login", { method: "POST", body: { identifier: email.trim(), password } });
  const claims = readClaims(tokens.accessToken);
  if (claims.role !== "ADMIN") {
    try {
      await apiFetch("/auth/logout", { method: "POST", accessToken: tokens.accessToken });
    } catch {
      // Best effort: the account is not an admin either way.
    }
    throw new ApiError(403, "This account is not an admin account.", null);
  }
  const stored: StoredAdminTokens = { userId: claims.sub ?? "", email: email.trim(), ...tokens };
  adminTokenStore.set(stored);
  return stored;
}

export async function adminSignOutFromBackend() {
  const stored = adminTokenStore.get();
  adminTokenStore.set(null);
  if (!stored) return;
  try {
    await apiFetch("/auth/logout", { method: "POST", accessToken: stored.accessToken });
  } catch {
    // Best effort: the local session is already cleared.
  }
}

let refreshInFlight: Promise<StoredAdminTokens | null> | null = null;

/** Gets a working session after `failed`'s access token was refused. One
 *  refresh runs at a time and everyone waiting shares it: the backend ends
 *  the session if an already used refresh token is sent again. */
async function refreshTokens(failed: StoredAdminTokens): Promise<StoredAdminTokens | null> {
  if (refreshInFlight) return refreshInFlight;
  const stored = adminTokenStore.get();
  if (!stored) return null;
  // Another request already refreshed while this one was waiting for its 401.
  if (stored.accessToken !== failed.accessToken) return stored;
  refreshInFlight = runRefresh(stored).finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

async function runRefresh(stored: StoredAdminTokens): Promise<StoredAdminTokens | null> {
  try {
    const tokens = await apiFetch<AuthTokens>("/auth/refresh", { method: "POST", body: { refreshToken: stored.refreshToken } });
    const next = { ...stored, ...tokens };
    adminTokenStore.set(next);
    return next;
  } catch (e) {
    // Only a refusal ends the session; an interrupted or unreachable
    // request must not sign the admin out.
    if (!(e instanceof ApiError) || e.status !== 401) throw e;
    adminTokenStore.set(null);
    return null;
  }
}

/** An authenticated request as the signed-in admin. Signs the admin out
 *  when the session can't be refreshed. */
export async function adminFetch<T>(path: string, options: Omit<ApiFetchOptions, "accessToken"> = {}): Promise<T> {
  const stored = adminTokenStore.get();
  if (!stored) throw new ApiError(401, "Your admin session has ended. Sign in again.", null);
  try {
    return await apiFetch<T>(path, { ...options, accessToken: stored.accessToken });
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) throw e;
    const refreshed = await refreshTokens(stored);
    if (!refreshed) throw new ApiError(401, "Your admin session has ended. Sign in again.", null);
    return apiFetch<T>(path, { ...options, accessToken: refreshed.accessToken });
  }
}
