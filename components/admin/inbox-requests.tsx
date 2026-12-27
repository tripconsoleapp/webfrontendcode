"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import type { InboxRequest, InboxStatus } from "@/lib/demo-inbox";

/**
 * Admin Panel — a list of website requests (lib/demo-inbox.ts) with one
 * open in detail. The caller supplies the decision controls, since a
 * listing and a trip are decided differently.
 */

export const INBOX_STATUS_LABEL: Record<InboxStatus, string> = {
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
  info_requested: "Changes requested",
};

const INBOX_STATUS_CLASS: Record<InboxStatus, string> = {
  pending: "bg-orange/10 text-orange",
  approved: "bg-mint text-navy",
  rejected: "bg-red-50 text-red-700",
  info_requested: "bg-navy/10 text-navy",
};

export function formatAdminDate(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function InboxStatusPill({ status }: { status: InboxStatus }) {
  return <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 font-body text-xs font-semibold", INBOX_STATUS_CLASS[status])}>{INBOX_STATUS_LABEL[status]}</span>;
}

export function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("rounded-full px-3 py-1.5 font-body text-sm font-medium transition-colors", active ? "bg-navy text-white" : "bg-navy/5 text-navy hover:bg-navy/10")}
    >
      {children}
    </button>
  );
}

export function InboxRequestBoard({
  requests,
  emptyText,
  renderActions,
}: {
  requests: InboxRequest[];
  emptyText: string;
  renderActions: (request: InboxRequest) => React.ReactNode;
}) {
  const [queue, setQueue] = useState<"open" | "decided">("open");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const isOpen = (r: InboxRequest) => r.status === "pending";
  const visible = useMemo(
    () => requests.filter((r) => (queue === "open" ? isOpen(r) : !isOpen(r))).sort((a, b) => a.submittedAt.localeCompare(b.submittedAt)),
    [requests, queue]
  );
  const selected = requests.find((r) => r.id === selectedId) ?? visible[0] ?? null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <FilterButton active={queue === "open"} onClick={() => setQueue("open")}>Open ({requests.filter(isOpen).length})</FilterButton>
        <FilterButton active={queue === "decided"} onClick={() => setQueue("decided")}>Decided ({requests.filter((r) => !isOpen(r)).length})</FilterButton>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <ul className="flex flex-col gap-2">
          {visible.length === 0 && <li className="rounded-2xl border border-dashed border-navy/15 p-6 text-center font-body text-sm text-text-grey">{queue === "open" ? emptyText : "Nothing decided yet."}</li>}
          {visible.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => setSelectedId(r.id)}
                className={cn("w-full rounded-2xl border p-4 text-left transition-colors", selected?.id === r.id ? "border-orange bg-orange/5" : "border-navy/10 bg-white hover:bg-navy/[0.02]")}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-body text-sm font-semibold text-navy">
                    {r.title}
                    {!r.sample && <span className="ml-2 rounded-full bg-mint px-2 py-0.5 align-middle font-body text-[11px] font-semibold text-navy">From website</span>}
                  </p>
                  <InboxStatusPill status={r.status} />
                </div>
                <p className="mt-1 font-body text-xs text-text-grey">
                  {r.subtitle} · {formatAdminDate(r.submittedAt)}
                </p>
              </button>
            </li>
          ))}
        </ul>

        {selected && (
          <div key={`${selected.id}:${selected.status}:${selected.snapshotId ?? ""}`} className="rounded-2xl border border-navy/10 bg-white p-6" style={{ boxShadow: "var(--tc-shadow-card)" }}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-bold text-navy">{selected.title}</h2>
                <p className="font-body text-sm text-text-grey">
                  {selected.subtitle} · submitted {formatAdminDate(selected.submittedAt)}
                </p>
              </div>
              <InboxStatusPill status={selected.status} />
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 font-body text-sm">
              {selected.details.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-text-grey">{label}</dt>
                  <dd className="font-medium text-navy">{value}</dd>
                </div>
              ))}
            </dl>
            {renderActions(selected)}
            {selected.history.length > 0 && (
              <>
                <h3 className="mt-6 font-heading text-sm font-semibold uppercase tracking-wide text-navy">History</h3>
                <ul className="mt-2 flex flex-col gap-2">
                  {selected.history.map((h, i) => (
                    <li key={i} className="rounded-xl bg-navy/[0.03] p-3 font-body text-sm">
                      <p className="font-medium text-navy">
                        {INBOX_STATUS_LABEL[h.status]} by {h.byName}
                      </p>
                      <p className="text-text-grey">{formatAdminDate(h.at)}</p>
                      {h.reason && <p className="mt-1 text-navy">&ldquo;{h.reason}&rdquo;</p>}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ReasonField({ id, label, value, onChange, placeholder }: { id: string; label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <>
      <label htmlFor={id} className="font-heading text-sm font-semibold uppercase tracking-wide text-navy">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        placeholder={placeholder}
        className="mt-2 w-full rounded-xl border border-navy/15 px-3 py-2 font-body text-sm text-navy outline-none focus:border-orange"
      />
    </>
  );
}

export function DemoOnlyNotice({ what }: { what: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-navy/15 p-6 text-center font-body text-sm text-text-grey">
      {what} isn&apos;t in the backend yet. Turn demo mode on to review the requests sent from the website.
    </p>
  );
}
