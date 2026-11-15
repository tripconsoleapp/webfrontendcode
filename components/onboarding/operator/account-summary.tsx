import { Mail, Phone } from "lucide-react";

/** Shows the email/phone already collected on the Signup screen instead of
 *  asking for them again — see lib/operator-onboarding.ts's header comment. */
export function AccountSummary({ email, phone }: { email: string; phone?: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3">
      <p className="font-body text-[11px] font-semibold uppercase tracking-wide text-text-grey">
        Your account
      </p>
      <div className="flex items-center gap-2 font-body text-sm text-navy">
        <Mail size={14} className="shrink-0 text-navy/50" />
        {email || "—"}
      </div>
      {phone && (
        <div className="flex items-center gap-2 font-body text-sm text-navy">
          <Phone size={14} className="shrink-0 text-navy/50" />
          {phone}
        </div>
      )}
    </div>
  );
}
