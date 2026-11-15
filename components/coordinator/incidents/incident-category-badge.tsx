import { IncidentCategory, INCIDENT_CATEGORY_LABEL } from "@/lib/coordinator-incidents-mock";

const CATEGORY_BADGE_CLASS: Record<IncidentCategory, string> = {
  delay: "bg-navy/10 text-navy",
  accommodation_issue: "bg-navy/10 text-navy",
  safety_concern: "bg-destructive-soft text-destructive",
  other: "bg-navy/10 text-navy",
};

export function IncidentCategoryBadge({ category }: { category: IncidentCategory }) {
  return (
    <span className={`inline-flex w-fit items-center rounded-full px-2.5 py-1 font-body text-xs font-semibold ${CATEGORY_BADGE_CLASS[category]}`}>
      {INCIDENT_CATEGORY_LABEL[category]}
    </span>
  );
}
