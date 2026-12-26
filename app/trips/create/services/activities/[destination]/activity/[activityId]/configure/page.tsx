import { AppShell } from "@/components/layout/app-shell";
import { BackendActivityConfigure } from "@/components/trips/backend-listing-routes";
import { ActivityConfigure } from "@/components/trips/activities/activity-configure";
import { getActivity } from "@/lib/mock-activity-catalog";

export default async function ActivityConfigureRoute({
  params,
  searchParams,
}: {
  params: Promise<{ destination: string; activityId: string }>;
  searchParams: Promise<{ template?: string; edit?: string }>;
}) {
  const { destination, activityId } = await params;
  const { template } = await searchParams;
  const activity = getActivity(activityId);

  if (!activity) {
    const backHref = `/trips/create/services/activities/${destination}/discover${template ? `?template=${template}` : ""}`;
    return (
      <AppShell>
        {/* Not a sample listing: it may be one this tab loaded from the backend. */}
        <BackendActivityConfigure id={activityId} destinationId={destination} template={template} backHref={backHref} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <ActivityConfigure destinationId={destination} activity={activity} template={template} />
    </AppShell>
  );
}
