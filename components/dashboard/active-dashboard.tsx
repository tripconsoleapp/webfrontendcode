import { DashboardHero } from "@/components/dashboard/dashboard-hero";
import { PlanEntry } from "@/components/dashboard/plan-entry";
import { ServiceCollection } from "@/components/dashboard/service-collection";
import { PilgrimageBanner } from "@/components/dashboard/pilgrimage-banner";
import { YourTrips } from "@/components/dashboard/your-trips";
import { RecommendationRail } from "@/components/dashboard/recommendation-rail";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { getDraftRow, getNextTripRow, type PlanTripRow } from "@/lib/plan/trips";
import { Template, getTemplateById } from "@/lib/mock-templates";

const RECOMMENDED_IDS = [
  "sabarimala-heritage",
  "munnar-nature",
  "wayanad-wildlife-trail",
  "alleppey-backwaters",
];

export function ActiveDashboard({
  name,
  avatarInitials,
  trips,
}: {
  name: string;
  avatarInitials: string;
  trips: PlanTripRow[];
}) {
  const draftTrip = getDraftRow(trips);
  // No draft → surface the next upcoming request in the hero instead of a
  // generic greeting — see lib/plan/trips.ts's getNextTripRow.
  const nextTrip = draftTrip ? null : getNextTripRow(trips);

  const recommended = RECOMMENDED_IDS.map(getTemplateById).filter(
    (template): template is Template => Boolean(template)
  );

  return (
    <div className="flex flex-col gap-16 md:gap-20">
      {/* 1. Hero — a normal block now, no overlapping ticket bar (that
         search panel moved into the Bus ticket card below). */}
      <DashboardHero name={name} avatarInitials={avatarInitials} roleLabel="Organizer" draftTrip={draftTrip} nextTrip={nextTrip} />

      {/* 2. Plan a trip — the three KTDC-mandated entry points */}
      <PlanEntry />

      {/* 3. Book a single service (now includes Bus ticket) */}
      <ScrollReveal>
        <ServiceCollection />
      </ScrollReveal>

      {/* 4. Pilgrimage program */}
      <ScrollReveal delay={0.05}>
        <PilgrimageBanner />
      </ScrollReveal>

      {/* 5. Recommended for You */}
      <ScrollReveal delay={0.1}>
        <RecommendationRail templates={recommended} />
      </ScrollReveal>

      {/* 6. Your Trips */}
      <ScrollReveal delay={0.15}>
        <YourTrips trips={trips} />
      </ScrollReveal>
    </div>
  );
}
