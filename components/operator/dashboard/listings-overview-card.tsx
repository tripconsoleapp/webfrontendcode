import Link from "next/link";
import { ListChecks } from "lucide-react";
import { BUSINESS_TYPE_OPTIONS, BusinessType } from "@/lib/operator-onboarding";
import { OperatorListing } from "@/lib/operator-listings-mock";

/** Phase 2 (Operator Business Console redesign) — "a well-designed
 *  listings overview": a per-category breakdown (how many of each listing
 *  type, and how many of those are live) rather than a second copy of the
 *  flat status counts the pending-action area and mini-stats already
 *  cover. Entirely derived from the existing `listings` array. */
export function ListingsOverviewCard({ listings }: { listings: OperatorListing[] }) {
  const rows = BUSINESS_TYPE_OPTIONS.map((type) => {
    const ofCategory = listings.filter((l) => l.category === type.id);
    const approved = ofCategory.filter((l) => l.status === "approved").length;
    return { type: type.id as BusinessType, label: type.label, total: ofCategory.length, approved };
  });

  const hasAny = listings.length > 0;

  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-6" style={{ boxShadow: "var(--tc-shadow-card)" }}>
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-lg font-semibold text-navy">Listings Overview</h3>
        <Link href="/operator/listings" className="font-body text-sm font-medium text-navy underline underline-offset-4">
          View All
        </Link>
      </div>

      {!hasAny ? (
        <div className="mt-4 flex flex-col items-center gap-2 py-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-mint/40 text-navy">
            <ListChecks size={20} />
          </span>
          <p className="font-body text-sm text-text-grey">No listings yet — add your first one to see a breakdown here.</p>
        </div>
      ) : (
        <div className="mt-5 flex flex-col gap-4">
          {rows.map((row) => (
            <div key={row.type}>
              <div className="flex items-center justify-between font-body text-sm">
                <span className="font-medium text-navy">{row.label}</span>
                <span className="text-text-grey">
                  {row.approved} of {row.total} live
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-navy/10">
                <div
                  className="h-full rounded-full bg-mint transition-[width]"
                  style={{ width: row.total > 0 ? `${(row.approved / row.total) * 100}%` : "0%" }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
