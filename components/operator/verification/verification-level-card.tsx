import { CheckCircle2, Circle, ShieldCheck } from "lucide-react";
import { OperatorFormalVerificationLevel, VERIFICATION_LEVEL_INFO } from "@/lib/operator-onboarding";
import { REQUIRED_DOCUMENT_SLOTS, VerificationDocument } from "@/lib/operator-verification-mock";

const LEVEL_BADGE_CLASS: Record<OperatorFormalVerificationLevel, string> = {
  unverified: "bg-navy/10 text-navy",
  verified: "bg-mint/40 text-navy",
  trusted: "bg-orange/15 text-orange",
};

/** Switches entirely by `formalLevel` — each tier gets its own content per
 *  Task 3, never a single generic "verification status" blob. */
export function VerificationLevelCard({
  formalLevel,
  documents,
}: {
  formalLevel: OperatorFormalVerificationLevel;
  documents: VerificationDocument[];
}) {
  const bySlot = new Map(documents.map((d) => [d.slotId, d]));

  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-6">
      <div className="flex items-center gap-2.5">
        <ShieldCheck size={18} className="text-navy/50" />
        <h3 className="font-heading text-lg font-semibold text-navy">Current Verification Level</h3>
      </div>

      <span className={`mt-3 inline-flex w-fit items-center rounded-full px-3 py-1 font-body text-sm font-semibold ${LEVEL_BADGE_CLASS[formalLevel]}`}>
        {VERIFICATION_LEVEL_INFO[formalLevel].label}
      </span>
      <p className="mt-2 font-body text-sm text-text-grey">{VERIFICATION_LEVEL_INFO[formalLevel].description}</p>

      {formalLevel === "unverified" && (
        <div className="mt-4">
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Required Documents Checklist</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {REQUIRED_DOCUMENT_SLOTS.filter((s) => s.required).map((slot) => {
              const approved = bySlot.get(slot.id)?.status === "approved";
              return (
                <li key={slot.id} className="flex items-center gap-2 font-body text-sm text-navy">
                  {approved ? <CheckCircle2 size={16} className="shrink-0 text-navy" /> : <Circle size={16} className="shrink-0 text-navy/30" />}
                  {slot.name}
                </li>
              );
            })}
          </ul>
          <p className="mt-3 font-body text-sm text-text-grey">
            Submit the required documents below. Your account stays Unverified, and your listings stay hidden from organizers,
            until an admin reviews and approves them — there&rsquo;s no way to change this yourself.
          </p>
        </div>
      )}

      {formalLevel === "verified" && (
        <div className="mt-4">
          <p className="font-body text-sm text-text-grey">
            Your required documents have been reviewed and approved. Your listings are now visible to organizers searching
            for services.
          </p>
          <p className="mt-3 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Next Step: Trusted Status</p>
          <p className="mt-1 font-body text-sm text-text-grey">
            Trusted is a higher tier reserved for operators an admin has chosen to feature for school and institutional
            trips. It&rsquo;s granted at an admin&rsquo;s discretion, not something you can apply for directly here.
          </p>
        </div>
      )}

      {formalLevel === "trusted" && (
        <div className="mt-4">
          <p className="font-body text-sm text-text-grey">
            You hold the highest verification tier. Organizers planning school and institutional trips see your listings
            with preferred placement.
          </p>
        </div>
      )}
    </div>
  );
}
