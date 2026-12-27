"use client";

import { AdminShell } from "@/components/admin/admin-shell";
import { FacilitationChargeSetting } from "@/components/admin/facilitation-charge-setting";
import { ADMIN_BACKEND_MODE } from "@/lib/admin/session";

export default function AdminPricingPage() {
  return (
    <AdminShell title="Pricing" permission="settings.manage">
      {() =>
        ADMIN_BACKEND_MODE ? (
          <FacilitationChargeSetting />
        ) : (
          <p className="rounded-2xl border border-dashed border-navy/15 p-6 font-body text-sm text-text-grey">
            Pricing is saved in the backend. Demo mode always uses a 5% facilitation charge.
          </p>
        )
      }
    </AdminShell>
  );
}
