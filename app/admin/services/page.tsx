"use client";

import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { BackendListingsBoard } from "@/components/admin/backend-listings-board";
import { DemoOnlyNotice, InboxRequestBoard, ReasonField } from "@/components/admin/inbox-requests";
import { Button } from "@/components/ui/button";
import { appendAuditEntry } from "@/lib/admin/audit-log";
import { ADMIN_BACKEND_MODE, type AdminSession } from "@/lib/admin/session";
import { decideInboxRequest, useDemoInbox, type InboxRequest } from "@/lib/demo-inbox";

/**
 * Services — listings Operators submitted for review. Demo mode: the
 * requests come from the website's Add Listing form (lib/demo-inbox.ts),
 * plus a few samples. The Operator sees the result on My Listings.
 */
function ListingDecision({ request, session }: { request: InboxRequest; session: AdminSession }) {
  const [reason, setReason] = useState("");
  if (request.status !== "pending") return null;

  const decide = (status: "approved" | "rejected") => {
    const text = reason.trim() || (status === "approved" ? "Listing details checked." : "");
    if (!text) return;
    decideInboxRequest(request.id, { status, reason: text, byName: session.name, at: new Date().toISOString() });
    appendAuditEntry({
      actorId: session.id,
      actorName: session.name,
      actorRoles: session.roles,
      action: status === "approved" ? "listing.approve" : "listing.reject",
      target: `Listing: ${request.title}`,
      reason: text,
    });
  };

  return (
    <div className="mt-6">
      <ReasonField
        id="listing-reason"
        label="Reason (sent to the operator)"
        value={reason}
        onChange={setReason}
        placeholder="Required to reject, e.g. Photos don't match the property. / Price per km is missing."
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="accent" size="sm" onClick={() => decide("approved")} className="gap-1.5">
          <CheckCircle2 size={15} /> Approve listing
        </Button>
        <Button variant="ghost" size="sm" onClick={() => decide("rejected")} disabled={!reason.trim()} className="gap-1.5 text-red-700 disabled:opacity-40">
          <XCircle size={15} /> Reject
        </Button>
      </div>
      <p className="mt-2 font-body text-xs text-text-grey">An approved listing becomes visible to organizers once the operator&apos;s account is verified.</p>
    </div>
  );
}

export default function AdminServicesPage() {
  const inbox = useDemoInbox();
  const listings = inbox.requests.filter((r) => r.kind === "listing");

  return (
    <AdminShell title="Services" permission="services.manage">
      {(session) =>
        ADMIN_BACKEND_MODE ? (
          <div className="flex flex-col gap-6 pb-10">
            <BackendListingsBoard />
            <DemoOnlyNotice what="Reviewing new listings" />
          </div>
        ) : (
          <div className="flex flex-col gap-4 pb-10">
            <p className="font-body text-sm text-text-grey">Listings operators submitted for review. Approve or reject each one; the operator sees the result on My Listings.</p>
            <InboxRequestBoard requests={listings} emptyText="No listing is waiting for review." renderActions={(r) => <ListingDecision request={r} session={session} />} />
          </div>
        )
      }
    </AdminShell>
  );
}
