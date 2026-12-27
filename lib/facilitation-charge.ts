"use client";

/**
 * The facilitation charge an admin has set (GET /settings/pricing). The last
 * known value is kept for this tab, so prices don't jump on each page.
 * Demo sessions use the default.
 */
import { useCallback, useEffect, useState } from "react";
import { createBrowserStore } from "@/lib/admin/browser-store";
import { useAuth } from "@/lib/auth-context";
import { DEMO_MODE } from "@/lib/demo-backend";
import { DEFAULT_FACILITATION_PERCENT } from "@/lib/trip-operations";

export interface PricingSettings {
  facilitationChargePercent: number;
  minPercent: number;
  maxPercent: number;
}

const store = createBrowserStore<number | null>({
  key: "tripconsole:facilitation-percent",
  storage: "session",
  fallback: null,
});

export function useFacilitationPercent() {
  const { status, isDemoSession, authedFetch } = useAuth();
  const live = !DEMO_MODE && status === "authenticated" && !isDemoSession;
  const stored = store.useValue();
  const [check, setCheck] = useState<"pending" | "done" | "failed">("pending");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    authedFetch<PricingSettings>("/settings/pricing")
      .then((s) => {
        store.set(s.facilitationChargePercent);
        if (!cancelled) setCheck("done");
      })
      .catch(() => !cancelled && setCheck("failed"));
    return () => {
      cancelled = true;
    };
  }, [live, authedFetch, version]);

  const reload = useCallback(() => {
    setCheck("pending");
    setVersion((v) => v + 1);
  }, []);

  return {
    percent: live && stored !== null ? stored : DEFAULT_FACILITATION_PERCENT,
    /** Checked with the backend on this page; submit only when true. */
    ready: status !== "loading" && (!live || check === "done"),
    failed: live && check === "failed",
    reload,
  };
}
