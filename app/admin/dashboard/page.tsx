"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, Banknote, Database, History, ShieldCheck } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { getCatalogStats, loadBackendListingStats } from "@/lib/admin/catalog-stats";
import { hasPermission } from "@/lib/admin/roles";
import { ADMIN_BACKEND_MODE } from "@/lib/admin/session";
import { demoEntryToRow, loadBackendAuditRows, useAuditLog } from "@/lib/admin/audit-log";
import { APPLICANT_TYPE_LABEL, isOpen, loadBackendApplications, useVerificationQueue } from "@/lib/admin/verification-queue";
import { useBackendData } from "@/lib/admin/use-backend-data";
import { formatInr, useDemoInbox } from "@/lib/demo-inbox";

const loadRecentActivity = () => loadBackendAuditRows(5);

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-navy/10 bg-white p-5 ${className}`} style={{ boxShadow: "var(--tc-shadow-card)" }}>
      {children}
    </section>
  );
}

export default function AdminDashboardPage() {
  const demoQueue = useVerificationQueue();
  const demoLog = useAuditLog();
  const backendApps = useBackendData(loadBackendApplications, ADMIN_BACKEND_MODE);
  const backendStats = useBackendData(loadBackendListingStats, ADMIN_BACKEND_MODE);
  const backendLog = useBackendData(loadRecentActivity, ADMIN_BACKEND_MODE);

  const apps = ADMIN_BACKEND_MODE ? backendApps.data ?? [] : demoQueue.apps;
  const catalog = ADMIN_BACKEND_MODE ? backendStats.data ?? [] : getCatalogStats();
  const entries = ADMIN_BACKEND_MODE ? backendLog.data ?? [] : demoLog.entries.map(demoEntryToRow);
  const loadError = backendApps.error ?? backendStats.error ?? backendLog.error;

  const inbox = useDemoInbox();
  const listingsToReview = inbox.requests.filter((r) => r.kind === "listing" && r.status === "pending").length;
  const tripsToVerify = inbox.requests.filter((r) => r.kind === "trip" && r.status === "pending").length;
  const confirmedBookings = inbox.bookings.filter((b) => b.status === "confirmed");

  const open = apps.filter(isOpen);
  const pendingOperators = open.filter((a) => a.applicantType === "OPERATOR").length;
  const pendingCoordinators = open.filter((a) => a.applicantType === "COORDINATOR").length;

  return (
    <AdminShell title="Dashboard" permission="dashboard.view">
      {(session) => (
        <div className="flex flex-col gap-6 pb-10">
          <div>
            <h2 className="font-heading text-2xl font-bold text-navy">Welcome, {session.name}.</h2>
            <p className="mt-1 font-body text-sm text-text-grey">Platform overview and the items that need attention.</p>
          </div>
          {loadError && <p className="rounded-xl bg-red-50 p-3 font-body text-sm text-red-700">Couldn&apos;t load everything from the backend: {loadError}</p>}

          <div className="grid gap-4 md:grid-cols-3">
            <Card className="md:col-span-1">
              <div className="flex items-center gap-2 text-orange">
                <ShieldCheck size={18} />
                <h3 className="font-heading text-sm font-semibold uppercase tracking-wide">Awaiting verification</h3>
              </div>
              <p className="mt-3 font-heading text-4xl font-bold text-navy">{open.length}</p>
              <p className="mt-1 font-body text-sm text-text-grey">
                {pendingOperators} {APPLICANT_TYPE_LABEL.OPERATOR.toLowerCase()}s · {pendingCoordinators} {APPLICANT_TYPE_LABEL.COORDINATOR.toLowerCase()}s
              </p>
              {hasPermission(session.roles, "verification.view") && (
                <Link href="/admin/verification" className="mt-4 inline-flex items-center gap-1 font-body text-sm font-semibold text-orange hover:underline">
                  Review queue <ArrowRight size={14} />
                </Link>
              )}
            </Card>

            <Card className="md:col-span-2">
              <div className="flex items-center gap-2 text-navy">
                <Database size={18} />
                <h3 className="font-heading text-sm font-semibold uppercase tracking-wide">{ADMIN_BACKEND_MODE ? "Live listings in the backend" : "Listing records the app reads today"}</h3>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {catalog.map((stat) => (
                  <div key={stat.key} className="rounded-xl bg-navy/[0.03] p-3" title={`Source: ${stat.source}`}>
                    <p className="font-heading text-xl font-bold text-navy">{stat.count}</p>
                    <p className="font-body text-xs text-text-grey">{stat.label}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 font-body text-xs text-text-grey">
                {ADMIN_BACKEND_MODE
                  ? "Verified, active listings in the backend database."
                  : "Counted from the frontend's demo catalogs. Hotels exist in two separate catalogs until listing data moves to the backend."}
              </p>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <div className="flex items-center gap-2 text-navy">
                <Banknote size={18} />
                <h3 className="font-heading text-sm font-semibold uppercase tracking-wide">Bookings &amp; revenue</h3>
              </div>
              {ADMIN_BACKEND_MODE ? (
                <div className="mt-3 flex items-start gap-2 rounded-xl bg-navy/[0.03] p-3">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0 text-orange" />
                  <p className="font-body text-sm text-navy">
                    Not shown. Booking counts, revenue and commission will appear here once they come from verified backend transaction records. No assumed figures are displayed.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mt-3 grid grid-cols-3 gap-3">
                    <div className="rounded-xl bg-navy/[0.03] p-3">
                      <p className="font-heading text-xl font-bold text-navy">{confirmedBookings.length}</p>
                      <p className="font-body text-xs text-text-grey">Confirmed bookings</p>
                    </div>
                    <div className="rounded-xl bg-navy/[0.03] p-3">
                      <p className="font-heading text-xl font-bold text-navy">{tripsToVerify}</p>
                      <p className="font-body text-xs text-text-grey">Trips to verify</p>
                    </div>
                    <div className="rounded-xl bg-navy/[0.03] p-3">
                      <p className="font-heading text-xl font-bold text-navy">{listingsToReview}</p>
                      <p className="font-body text-xs text-text-grey">Listings to review</p>
                    </div>
                  </div>
                  <p className="mt-3 font-body text-xs text-text-grey">
                    Demo figures from this browser: booking value {formatInr(confirmedBookings.reduce((sum, b) => sum + b.amount, 0))}. Real revenue will come from backend payment records.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-4">
                    {hasPermission(session.roles, "bookings.view") && (
                      <Link href="/admin/bookings" className="inline-flex items-center gap-1 font-body text-sm font-semibold text-orange hover:underline">
                        Trips &amp; bookings <ArrowRight size={14} />
                      </Link>
                    )}
                    {hasPermission(session.roles, "services.manage") && (
                      <Link href="/admin/services" className="inline-flex items-center gap-1 font-body text-sm font-semibold text-orange hover:underline">
                        Listings to review <ArrowRight size={14} />
                      </Link>
                    )}
                  </div>
                </>
              )}
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-navy">
                  <History size={18} />
                  <h3 className="font-heading text-sm font-semibold uppercase tracking-wide">Recent admin activity</h3>
                </div>
                <Link href="/admin/audit-log" className="font-body text-sm font-semibold text-orange hover:underline">
                  Full log
                </Link>
              </div>
              {entries.length === 0 ? (
                <p className="mt-3 font-body text-sm text-text-grey">No admin activity yet.</p>
              ) : (
                <ul className="mt-3 flex flex-col divide-y divide-navy/5">
                  {entries.slice(0, 5).map((e) => (
                    <li key={e.id} className="py-2">
                      <p className="font-body text-sm text-navy">
                        <span className="font-semibold">{e.actor}</span> · {e.action}
                        {e.target ? ` · ${e.target}` : ""}
                      </p>
                      <p className="font-body text-xs text-text-grey">{formatWhen(e.at)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
