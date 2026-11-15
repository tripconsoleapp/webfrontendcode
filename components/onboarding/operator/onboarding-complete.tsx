import Link from "next/link";
import { Clock3, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OperatorVerificationStatus } from "@/lib/operator-onboarding";

const STATUS_LABEL: Record<OperatorVerificationStatus, string> = {
  unverified: "Unverified",
  pending_review: "Pending Review",
};

const STATUS_DESCRIPTION: Record<OperatorVerificationStatus, string> = {
  unverified: "Your listings stay hidden from organizers until this is reviewed.",
  pending_review: "Your business details are in, and your listings stay hidden from organizers until an admin reviews and verifies your account.",
};

export function OnboardingComplete({ businessName, status }: { businessName: string; status: OperatorVerificationStatus }) {
  return (
    <div className="flex flex-col gap-6">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-mint/20 text-navy">
        <PartyPopper size={22} />
      </span>

      <div>
        <h1 className="text-[2.5rem] font-heading font-semibold leading-[1.02] text-navy">
          You&rsquo;re all set, {businessName || "there"}.
        </h1>
        <p className="mt-2 font-body text-base text-text-grey">
          Your Operator account has been created in this demo environment.
        </p>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3.5">
        <Clock3 size={18} className="shrink-0 text-navy/60" />
        <div>
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
            Verification Status
          </p>
          <p className="font-body text-base font-semibold text-navy">{STATUS_LABEL[status]}</p>
        </div>
      </div>

      <p className="font-body text-sm text-text-grey">{STATUS_DESCRIPTION[status]}</p>

      <Link href="/operator/dashboard">
        <Button variant="accent" size="lg" className="w-full">
          Continue to Dashboard
        </Button>
      </Link>
    </div>
  );
}
