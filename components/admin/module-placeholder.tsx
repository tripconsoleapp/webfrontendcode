"use client";

import { Construction } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import type { AdminPermission } from "@/lib/admin/roles";

/** A planned admin module that isn't built yet. Says so plainly instead of
 *  showing empty tables or invented numbers. */
export function ModulePlaceholder({
  title,
  permission,
  plannedFeatures,
  dependsOn,
}: {
  title: string;
  permission: AdminPermission;
  plannedFeatures: string[];
  dependsOn: string;
}) {
  return (
    <AdminShell title={title} permission={permission}>
      {() => (
        <div className="max-w-2xl rounded-2xl border border-dashed border-navy/20 p-6">
          <div className="flex items-center gap-2 text-orange">
            <Construction size={18} />
            <p className="font-body text-xs font-semibold uppercase tracking-wide">Coming next</p>
          </div>
          <h2 className="mt-2 font-heading text-lg font-bold text-navy">{title} isn&apos;t built yet</h2>
          <p className="mt-3 font-body text-sm font-semibold text-navy">Planned:</p>
          <ul className="mt-1 list-disc pl-5 font-body text-sm text-navy">
            {plannedFeatures.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <p className="mt-4 font-body text-sm text-text-grey">Depends on: {dependsOn}</p>
        </div>
      )}
    </AdminShell>
  );
}
