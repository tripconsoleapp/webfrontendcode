import { Clock3, ShieldCheck } from "lucide-react";
import {
  OperatorVerificationStatus,
  OperatorFormalVerificationLevel,
  VERIFICATION_LEVEL_INFO,
} from "@/lib/operator-onboarding";

const REVIEW_STATUS_LABEL: Record<OperatorVerificationStatus, string> = {
  unverified: "Not Submitted",
  pending_review: "Pending Review",
};

const REVIEW_STATUS_DESCRIPTION: Record<OperatorVerificationStatus, string> = {
  unverified: "Finish onboarding to submit your business for review.",
  pending_review: "Your business details have been submitted. There's no admin review queue in this demo build yet, so this status won't change on its own.",
};

/** Two distinct cards, intentionally never merged into one: "Review
 *  Status" (has this registration been submitted?) and "Verification
 *  Level" (the formal Unverified/Verified/Trusted tier). Conflating them
 *  was explicitly called out as a mistake to avoid in this phase's brief —
 *  see lib/operator-onboarding.ts's header comment on the two types. */
export function VerificationCards({
  reviewStatus,
  formalLevel,
}: {
  reviewStatus: OperatorVerificationStatus;
  formalLevel: OperatorFormalVerificationLevel;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="rounded-2xl border border-navy/10 bg-white p-6">
        <div className="flex items-center gap-2.5">
          <Clock3 size={16} className="text-navy/50" />
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Review Status</p>
        </div>
        <p className="mt-2 font-heading text-xl font-bold text-navy">{REVIEW_STATUS_LABEL[reviewStatus]}</p>
        <p className="mt-1.5 font-body text-sm text-text-grey">{REVIEW_STATUS_DESCRIPTION[reviewStatus]}</p>
      </div>

      <div className="rounded-2xl border border-navy/10 bg-white p-6">
        <div className="flex items-center gap-2.5">
          <ShieldCheck size={16} className="text-navy/50" />
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Verification Level</p>
        </div>
        <p className="mt-2 font-heading text-xl font-bold text-navy">{VERIFICATION_LEVEL_INFO[formalLevel].label}</p>
        <p className="mt-1.5 font-body text-sm text-text-grey">{VERIFICATION_LEVEL_INFO[formalLevel].description}</p>
      </div>
    </div>
  );
}
