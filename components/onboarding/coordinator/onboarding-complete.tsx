import Link from "next/link";
import { CheckCircle2, Clock3, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";

export function OnboardingComplete({ fullName }: { fullName: string }) {
  return (
    <div className="flex flex-col gap-6">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-mint/20 text-navy">
        <PartyPopper size={22} />
      </span>

      <div>
        <h1 className="text-[2.5rem] font-heading font-semibold leading-[1.02] text-navy">
          You&rsquo;re all set, {fullName || "there"}.
        </h1>
        <p className="mt-2 font-body text-base text-text-grey">
          Your Field Coordinator account has been created in this demo environment.
        </p>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-mint/50 bg-mint/15 px-4 py-3.5">
        <CheckCircle2 size={18} className="shrink-0 text-navy" />
        <p className="font-body text-sm font-medium text-navy">Phone number verified</p>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3.5">
        <Clock3 size={18} className="mt-0.5 shrink-0 text-navy/60" />
        <div>
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Verification Status</p>
          <p className="font-body text-base font-semibold text-navy">Unverified</p>
          <p className="mt-1 font-body text-sm text-text-grey">
            Additional verification is required before you can be assigned to eligible trips — that process isn&rsquo;t part
            of this demo yet.
          </p>
        </div>
      </div>

      <Link href="/coordinator/dashboard">
        <Button variant="accent" size="lg" className="w-full">
          Continue to Dashboard
        </Button>
      </Link>
    </div>
  );
}
