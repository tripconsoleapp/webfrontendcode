import { DashboardHero } from "@/components/dashboard/dashboard-hero";
import { ServiceCollection } from "@/components/dashboard/service-collection";
import { PilgrimageBanner } from "@/components/dashboard/pilgrimage-banner";
import { YourTrips } from "@/components/dashboard/your-trips";
import { RecommendationRail } from "@/components/dashboard/recommendation-rail";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { Trip } from "@/lib/mock-trips";
import { getMostRecentDraft } from "@/lib/user-trips";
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
  trips: Trip[];
}) {
  const draftTrip = getMostRecentDraft(trips);

  // No draft → surface the next confirmed trip in the hero instead of a
  // generic greeting: the nearest trip that hasn't started yet, or (this
  // demo's dates are fixed in the past relative to "today") the most
  // recently dated one as a fallback so the hero never has nothing to show.
  const nonDraftTrips = trips.filter((trip) => trip.status !== "draft");
  const upcomingTrips = nonDraftTrips
    .filter((trip) => new Date(trip.startDate).getTime() >= Date.now())
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  const mostRecentTrip = nonDraftTrips
    .slice()
    .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime())[0];
  const nextTrip = draftTrip ? null : upcomingTrips[0] ?? mostRecentTrip ?? null;

  const recommended = RECOMMENDED_IDS.map(getTemplateById).filter(
    (template): template is Template => Boolean(template)
  );

  return (
    <div className="flex flex-col gap-16 md:gap-20">
      {/* 1. Hero — a normal block now, no overlapping ticket bar (that
         search panel moved into the Bus ticket card below). */}
      <DashboardHero name={name} avatarInitials={avatarInitials} roleLabel="Organizer" draftTrip={draftTrip} nextTrip={nextTrip} />

      {/* 2. Book a single service (now includes Bus ticket) */}
      <ScrollReveal>
        <ServiceCollection />
      </ScrollReveal>

      {/* 3. Pilgrimage program */}
      <ScrollReveal delay={0.05}>
        <PilgrimageBanner />
      </ScrollReveal>

      {/* 4. Recommended for You */}
      <ScrollReveal delay={0.1}>
        <RecommendationRail templates={recommended} />
      </ScrollReveal>

      {/* 5. Your Trips */}
      <ScrollReveal delay={0.15}>
        <YourTrips trips={trips} />
      </ScrollReveal>
    </div>
  );
}
