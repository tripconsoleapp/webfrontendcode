"use client";

import { BUSINESS_TYPE_OPTIONS, OperatorBusinessInfo, ProfileCompletion } from "@/lib/operator-onboarding";
import { getInitials } from "@/lib/mock-user";

const TYPE_LABEL = Object.fromEntries(BUSINESS_TYPE_OPTIONS.map((o) => [o.id, o.label]));

/** The business-overview snapshot at the top of the Profile page — purely
 *  derived display, never editable here (editing happens in the Business
 *  Information / Contact Information / Business Categories cards below). */
export function ProfileOverviewCard({
  business,
  completion,
  showVerificationLink,
}: {
  business: OperatorBusinessInfo;
  completion: ProfileCompletion;
  showVerificationLink: boolean;
}) {
  const initials = business.businessName ? getInitials(business.businessName) : "OP";

  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-navy text-xl font-semibold text-white">
            {initials}
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-xl font-bold text-navy sm:text-2xl">{business.businessName || "Your Business"}</h2>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {business.businessTypes.length > 0 ? (
                business.businessTypes.map((t) => (
                  <span key={t} className="rounded-full bg-mint/30 px-2.5 py-0.5 font-body text-xs font-semibold text-navy">
                    {TYPE_LABEL[t]}
                  </span>
                ))
              ) : (
                <span className="font-body text-xs text-text-grey">No business category set</span>
              )}
            </div>
            <p className="mt-2 font-body text-sm text-text-grey">
              {business.city && business.state ? `${business.city}, ${business.state}` : "Location not set"}
            </p>
            <div className="mt-1 flex flex-col gap-0.5 font-body text-sm text-text-grey sm:flex-row sm:gap-4">
              <span>{business.businessPhone ? `+91 ${business.businessPhone}` : "No phone set"}</span>
              <span>{business.businessEmail || "No email set"}</span>
            </div>
          </div>
        </div>

        <div className="w-full shrink-0 sm:w-56">
          <div className="flex items-center justify-between font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
            <span>Profile Completion</span>
            <span className="text-navy">{completion.percent}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-navy/10">
            <div
              className="h-full rounded-full bg-orange transition-[width]"
              style={{ width: `${completion.percent}%` }}
            />
          </div>
          {completion.missing.length > 0 && (
            <p className="mt-2 font-body text-xs text-text-grey">
              Missing: {completion.missing.join(", ")}
            </p>
          )}
          {showVerificationLink && (
            <a href="#verification" className="mt-2 inline-block font-body text-xs font-semibold text-orange underline underline-offset-2">
              View verification status
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
