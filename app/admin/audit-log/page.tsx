"use client";

import { useMemo, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { ADMIN_BACKEND_MODE } from "@/lib/admin/session";
import { demoEntryToRow, loadBackendAuditRows, useAuditLog, type AuditKind } from "@/lib/admin/audit-log";
import { useBackendData } from "@/lib/admin/use-backend-data";

const FILTERS: { id: "all" | AuditKind; label: string }[] = [
  { id: "all", label: "All" },
  { id: "verification", label: "Verification" },
  { id: "other", label: "Listings, trips & bookings" },
  { id: "auth", label: "Sign-ins" },
];

export default function AdminAuditLogPage() {
  const demo = useAuditLog();
  const backend = useBackendData(loadBackendAuditRows, ADMIN_BACKEND_MODE);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");

  const rows = useMemo(() => (ADMIN_BACKEND_MODE ? backend.data ?? [] : demo.entries.map(demoEntryToRow)), [backend.data, demo.entries]);
  const loaded = ADMIN_BACKEND_MODE ? !backend.loading : demo.loaded;
  const visible = useMemo(() => rows.filter((r) => filter === "all" || r.kind === filter), [rows, filter]);

  return (
    <AdminShell title="Audit Log" permission="audit.view">
      {() => (
        <div className="flex flex-col gap-5 pb-10">
          <p className="font-body text-sm text-text-grey">
            {ADMIN_BACKEND_MODE
              ? "The latest 100 entries from the backend audit log: every sign-in and every document review, for all users. Entries can't be edited or deleted."
              : "Every admin sign-in and every decision is recorded here and can't be edited or deleted. In demo mode the log is kept in this browser only."}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn("rounded-full px-3 py-1.5 font-body text-sm font-medium", filter === f.id ? "bg-navy text-white" : "bg-navy/5 text-navy hover:bg-navy/10")}
              >
                {f.label}
              </button>
            ))}
            {ADMIN_BACKEND_MODE && (
              <Button variant="ghost" size="sm" onClick={backend.reload} className="ml-auto">
                Refresh
              </Button>
            )}
          </div>
          {backend.error && <p className="rounded-xl bg-red-50 p-3 font-body text-sm text-red-700">{backend.error}</p>}

          <div className="overflow-x-auto rounded-2xl border border-navy/10">
            <table className="w-full min-w-[720px] text-left font-body text-sm">
              <thead className="bg-navy/[0.03] text-xs uppercase tracking-wide text-text-grey">
                <tr>
                  <th className="px-4 py-3 font-semibold">When</th>
                  <th className="px-4 py-3 font-semibold">{ADMIN_BACKEND_MODE ? "User" : "Admin"}</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Target</th>
                  <th className="px-4 py-3 font-semibold">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/5">
                {!loaded && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-text-grey">Loading…</td>
                  </tr>
                )}
                {loaded && visible.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-text-grey">No entries yet.</td>
                  </tr>
                )}
                {visible.map((e) => (
                  <tr key={e.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3 text-text-grey">{new Date(e.at).toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-navy">{e.actor}</p>
                      <p className="text-xs text-text-grey">{e.actorDetail}</p>
                    </td>
                    <td className="px-4 py-3 text-navy">{e.action}</td>
                    <td className="px-4 py-3 text-navy">{e.target ?? "—"}</td>
                    <td className="px-4 py-3 text-navy">{e.reason ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
