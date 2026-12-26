import { DashboardHero } from "@/components/dashboard/dashboard-hero";
import { PlanEntry } from "@/components/dashboard/plan-entry";
import { ServiceCollection } from "@/components/dashboard/service-collection";
import { PilgrimageBanner } from "@/components/dashboard/pilgrimage-banner";
import { YourTrips } from "@/components/dashboard/your-trips";
import { RecommendationRail } from "@/components/dashboard/recommendation-rail";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { Template, getTemplateById } from "@/lib/mock-templates";

const RECOMMENDED_IDS = [
  "sabarimala-pilgrimage",
  "guruvayur-district",
  "school-excursion",
  "coorg-adventure",
];

export function EmptyDashboard({ name, avatarInitials }: { name: string; avatarInitials: string }) {
  const recommended = RECOMMENDED_IDS.map(getTemplateById).filter(
    (template): template is Template => Boolean(template)
  );

  return (
    <div className="flex flex-col gap-14 md:gap-16">
      {/* 1. Hero — visible in the empty state too, first-time greeting */}
      <DashboardHero name={name} avatarInitials={avatarInitials} roleLabel="Organizer" draftTrip={null} nextTrip={null} />

      {/* 2. Plan a trip — the three KTDC-mandated entry points */}
      <PlanEntry />

      {/* 3. Book a single service (now includes Bus ticket) */}
      <ScrollReveal>
        <ServiceCollection />
      </ScrollReveal>

      {/* 4. Pilgrimage program */}
      <ScrollReveal>
        <PilgrimageBanner />
      </ScrollReveal>

      {/* 5. Recommended for You */}
      <ScrollReveal>
        <RecommendationRail templates={recommended} />
      </ScrollReveal>

      {/* 6. Your Trips — renders its own "Your trips will appear here"
         placeholder since there are no trips yet (it still shows real
         rows if upcoming tickets exist). No filter tabs for a user with
         no trips. */}
      <ScrollReveal>
        <YourTrips trips={[]} />
      </ScrollReveal>
    </div>
  );
}
