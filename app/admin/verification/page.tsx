"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, FileText, Info, XCircle } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { hasPermission } from "@/lib/admin/roles";
import { ADMIN_BACKEND_MODE, type AdminSession } from "@/lib/admin/session";
import { useBackendData } from "@/lib/admin/use-backend-data";
import {
  APPLICANT_TYPE_LABEL,
  APPLICATION_STATUS_CLASS,
  APPLICATION_STATUS_LABEL,
  decideApplication,
  decideBackendApplication,
  isOpen,
  loadBackendApplications,
  useVerificationQueue,
  type ApplicantType,
  type SubmittedDocument,
  type VerificationApplication,
  type VerificationDecision,
} from "@/lib/admin/verification-queue";

const DOC_STATE_LABEL: Record<NonNullable<SubmittedDocument["state"]>, { label: string; className: string }> = {
  pending: { label: "Waiting for review", className: "text-orange" },
  verified: { label: "Approved", className: "text-navy" },
  rejected: { label: "Rejected", className: "text-red-700" },
  missing: { label: "Not uploaded", className: "text-red-700" },
};

/** A document the admin can tick: one waiting for review. The fixed demo
 *  samples have no per-document state, so all of theirs can be ticked. */
function isCheckable(doc: SubmittedDocument) {
  return doc.state === undefined || doc.state === "pending";
}

type QueueFilter = "open" | "decided";
type TypeFilter = "ALL" | ApplicantType;

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function StatusPill({ app }: { app: VerificationApplication }) {
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 font-body text-xs font-semibold", APPLICATION_STATUS_CLASS[app.status])}>
      {APPLICATION_STATUS_LABEL[app.status]}
    </span>
  );
}

function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full px-3 py-1.5 font-body text-sm font-medium transition-colors",
        active ? "bg-navy text-white" : "bg-navy/5 text-navy hover:bg-navy/10"
      )}
    >
      {children}
    </button>
  );
}

function ApplicationDetail({ app, session, onDecided }: { app: VerificationApplication; session: AdminSession; onDecided: (id: string) => void }) {
  const [checked, setChecked] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hasReviewable = app.documents.some(isCheckable);
  const canDecide = hasPermission(session.roles, "verification.decide") && isOpen(app) && hasReviewable;

  const requiredDocs = app.documents.filter((d) => d.required);
  const allRequiredChecked = requiredDocs.every((d) => d.state === "verified" || (isCheckable(d) && checked.includes(d.name)));

  const decide = async (status: VerificationDecision["status"]) => {
    setError(null);
    setBusy(true);
    try {
      if (ADMIN_BACKEND_MODE) await decideBackendApplication(app, status, reason, checked);
      else decideApplication(session, app.id, status, reason, checked);
      // Keep this application on screen so the admin sees the result,
      // even though it has now left the "Open" list.
      onDecided(app.id);
      setReason("");
      setChecked([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = (name: string) => setChecked((c) => (c.includes(name) ? c.filter((n) => n !== name) : [...c, name]));

  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-6" style={{ boxShadow: "var(--tc-shadow-card)" }}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{APPLICANT_TYPE_LABEL[app.applicantType]} application</p>
          <h2 className="font-heading text-xl font-bold text-navy">{app.name}</h2>
          <p className="font-body text-sm text-text-grey">Submitted {formatDate(app.submittedAt)}</p>
        </div>
        <StatusPill app={app} />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 font-body text-sm">
        <div><dt className="text-text-grey">Contact person</dt><dd className="font-medium text-navy">{app.contactPerson}</dd></div>
        <div><dt className="text-text-grey">City</dt><dd className="font-medium text-navy">{app.city}</dd></div>
        <div><dt className="text-text-grey">Phone</dt><dd className="font-medium text-navy">{app.phone}</dd></div>
        <div><dt className="text-text-grey">Email</dt><dd className="truncate font-medium text-navy">{app.email}</dd></div>
        {app.categories.length > 0 && (
          <div className="col-span-2">
            <dt className="text-text-grey">{app.applicantType === "OPERATOR" ? "Service categories" : "Languages and regions"}</dt>
            <dd className="font-medium text-navy">{app.categories.join(", ")}</dd>
          </div>
        )}
      </dl>

      <h3 className="mt-6 font-heading text-sm font-semibold uppercase tracking-wide text-navy">Documents</h3>
      <p className="font-body text-xs text-text-grey">
        {canDecide
          ? "Tick each document after you have checked it. Every required document must be checked before approval."
          : ADMIN_BACKEND_MODE || app.source === "website"
            ? isOpen(app)
              ? "No uploaded document is waiting for review. The applicant has to upload the rejected or missing documents."
              : "Review state of each document."
            : "Document files are not attached in demo mode."}
      </p>
      <ul className="mt-3 flex flex-col gap-2">
        {app.documents.map((doc) => (
          <li key={doc.name}>
            <label className={cn("flex items-center gap-3 rounded-xl border border-navy/10 px-3 py-2", canDecide && isCheckable(doc) && "cursor-pointer hover:bg-navy/[0.02]")}>
              {canDecide && isCheckable(doc) ? (
                <input type="checkbox" checked={checked.includes(doc.name)} onChange={() => toggle(doc.name)} className="accent-orange" />
              ) : (
                <FileText size={15} className="text-text-grey" />
              )}
              <span className="flex-1 font-body text-sm text-navy">{doc.name}</span>
              {doc.state && <span className={cn("font-body text-xs font-semibold", DOC_STATE_LABEL[doc.state].className)}>{DOC_STATE_LABEL[doc.state].label}</span>}
              <span className="font-body text-xs text-text-grey">{doc.required ? "Required" : "Optional"}</span>
            </label>
          </li>
        ))}
      </ul>

      {canDecide && (
        <div className="mt-6">
          <label htmlFor="decision-reason" className="font-heading text-sm font-semibold uppercase tracking-wide text-navy">
            {ADMIN_BACKEND_MODE || app.source === "website" ? "Reason (sent to the applicant with rejected documents)" : "Reason (recorded in the audit log)"}
          </label>
          <textarea
            id="decision-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="e.g. All documents checked and valid. / GST certificate doesn't match the business name."
            className="mt-2 w-full rounded-xl border border-navy/15 px-3 py-2 font-body text-sm text-navy outline-none focus:border-orange"
          />
          {error && <p className="mt-2 font-body text-sm text-red-700">{error}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="accent" size="sm" onClick={() => decide("approved")} disabled={busy || !allRequiredChecked || !reason.trim()} className="gap-1.5 disabled:opacity-40">
              <CheckCircle2 size={15} /> Approve
            </Button>
            <Button variant="outline" size="sm" onClick={() => decide("info_requested")} disabled={busy || !reason.trim()} className="gap-1.5 disabled:opacity-40">
              <Info size={15} /> Request more info
            </Button>
            <Button variant="ghost" size="sm" onClick={() => decide("rejected")} disabled={busy || !reason.trim()} className="gap-1.5 text-red-700 disabled:opacity-40">
              <XCircle size={15} /> Reject
            </Button>
          </div>
        </div>
      )}

      {!hasPermission(session.roles, "verification.decide") && isOpen(app) && (
        <p className="mt-6 rounded-xl bg-navy/[0.03] p-3 font-body text-sm text-navy">Your role can view this queue but not decide applications.</p>
      )}

      {app.decisions.length > 0 && (
        <>
          <h3 className="mt-6 font-heading text-sm font-semibold uppercase tracking-wide text-navy">History</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {app.decisions.map((d, i) => (
              <li key={i} className="rounded-xl bg-navy/[0.03] p-3 font-body text-sm">
                <p className="font-medium text-navy">
                  {APPLICATION_STATUS_LABEL[d.status]} by {d.byName}
                </p>
                <p className="text-text-grey">{formatDate(d.at)}</p>
                <p className="mt-1 text-navy">&ldquo;{d.reason}&rdquo;</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default function AdminVerificationPage() {
  const demo = useVerificationQueue();
  const backend = useBackendData(loadBackendApplications, ADMIN_BACKEND_MODE);
  const apps = useMemo(() => (ADMIN_BACKEND_MODE ? backend.data ?? [] : demo.apps), [backend.data, demo.apps]);
  const { reload } = backend;
  const onDecided = (id: string) => {
    setSelectedId(id);
    if (ADMIN_BACKEND_MODE) reload();
  };
  const [queue, setQueue] = useState<QueueFilter>("open");
  const [type, setType] = useState<TypeFilter>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visible = useMemo(
    () =>
      apps
        .filter((a) => (queue === "open" ? isOpen(a) : !isOpen(a)))
        .filter((a) => type === "ALL" || a.applicantType === type)
        .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt)),
    [apps, queue, type]
  );

  const selected = apps.find((a) => a.id === selectedId) ?? visible[0] ?? null;

  return (
    <AdminShell title="Verification" permission="verification.view">
      {(session) => (
        <div className="flex flex-col gap-5 pb-10">
          <div className="flex flex-wrap items-center gap-2">
            <FilterButton active={queue === "open"} onClick={() => setQueue("open")}>Open ({apps.filter(isOpen).length})</FilterButton>
            <FilterButton active={queue === "decided"} onClick={() => setQueue("decided")}>Decided ({apps.filter((a) => !isOpen(a)).length})</FilterButton>
            <span className="mx-2 h-5 w-px bg-navy/10" />
            <FilterButton active={type === "ALL"} onClick={() => setType("ALL")}>All</FilterButton>
            <FilterButton active={type === "OPERATOR"} onClick={() => setType("OPERATOR")}>Operators</FilterButton>
            {!ADMIN_BACKEND_MODE && <FilterButton active={type === "COORDINATOR"} onClick={() => setType("COORDINATOR")}>Coordinators</FilterButton>}
            {ADMIN_BACKEND_MODE && (
              <Button variant="ghost" size="sm" onClick={reload} className="ml-auto">
                Refresh
              </Button>
            )}
          </div>
          {ADMIN_BACKEND_MODE && (
            <p className="font-body text-xs text-text-grey">Operators from the backend. Field Coordinator verification isn&apos;t in the backend yet.</p>
          )}
          {backend.error && <p className="rounded-xl bg-red-50 p-3 font-body text-sm text-red-700">{backend.error}</p>}
          {ADMIN_BACKEND_MODE && backend.loading && !backend.data && <p className="font-body text-sm text-text-grey">Loading…</p>}

          <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <ul className="flex flex-col gap-2">
              {visible.length === 0 && <li className="rounded-2xl border border-dashed border-navy/15 p-6 text-center font-body text-sm text-text-grey">Nothing here.</li>}
              {visible.map((app) => (
                <li key={app.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(app.id)}
                    className={cn(
                      "w-full rounded-2xl border p-4 text-left transition-colors",
                      selected?.id === app.id ? "border-orange bg-orange/5" : "border-navy/10 bg-white hover:bg-navy/[0.02]"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-body text-sm font-semibold text-navy">
                        {app.name}
                        {app.source === "website" && <span className="ml-2 rounded-full bg-mint px-2 py-0.5 align-middle font-body text-[11px] font-semibold text-navy">From website</span>}
                      </p>
                      <StatusPill app={app} />
                    </div>
                    <p className="mt-1 font-body text-xs text-text-grey">
                      {APPLICANT_TYPE_LABEL[app.applicantType]} · {app.city} · {formatDate(app.submittedAt)}
                    </p>
                  </button>
                </li>
              ))}
            </ul>

            {selected ? <ApplicationDetail key={`${selected.id}:${selected.status}`} app={selected} session={session} onDecided={onDecided} /> : null}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
