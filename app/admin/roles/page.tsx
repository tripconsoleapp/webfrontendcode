"use client";

import { Check, Minus } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { ALL_PERMISSIONS, PERMISSION_LABEL, ROLE_DESCRIPTION, ROLE_LABEL, ROLE_PERMISSIONS, type AdminRole } from "@/lib/admin/roles";

const ROLES = Object.keys(ROLE_LABEL) as AdminRole[];

export default function AdminRolesPage() {
  return (
    <AdminShell title="Roles & Access" permission="dashboard.view">
      {(session) => (
        <div className="flex flex-col gap-5 pb-10">
          <p className="font-body text-sm text-text-grey">
            You are signed in as <span className="font-semibold text-navy">{session.roles.map((r) => ROLE_LABEL[r]).join(" + ")}</span>. One person can hold several roles; each permission is granted explicitly. Assigning roles to real admin accounts needs the backend.
          </p>

          <div className="overflow-x-auto rounded-2xl border border-navy/10">
            <table className="w-full min-w-[860px] text-left font-body text-sm">
              <thead className="bg-navy/[0.03] text-xs uppercase tracking-wide text-text-grey">
                <tr>
                  <th className="px-4 py-3 font-semibold">Permission</th>
                  {ROLES.map((role) => (
                    <th key={role} className="px-3 py-3 text-center font-semibold" title={ROLE_DESCRIPTION[role]}>
                      {ROLE_LABEL[role]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/5">
                {ALL_PERMISSIONS.map((perm) => (
                  <tr key={perm}>
                    <td className="px-4 py-2.5 text-navy">{PERMISSION_LABEL[perm]}</td>
                    {ROLES.map((role) => (
                      <td key={role} className="px-3 py-2.5 text-center">
                        {ROLE_PERMISSIONS[role].includes(perm) ? (
                          <Check size={16} className="inline text-orange" aria-label="Allowed" />
                        ) : (
                          <Minus size={16} className="inline text-navy/20" aria-label="Not allowed" />
                        )}
                      </td>
                    ))}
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
