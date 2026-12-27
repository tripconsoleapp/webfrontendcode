import { AppShell } from "@/components/layout/app-shell";
import { BackendActivityDetail } from "@/components/trips/backend-listing-routes";
import { ActivityDetail } from "@/components/trips/activities/activity-detail";
import { getActivity } from "@/lib/mock-activity-catalog";

export default async function ActivityDetailRoute({
  params,
  searchParams,
}: {
  params: Promise<{ destination: string; activityId: string }>;
  searchParams: Promise<{ template?: string }>;
}) {
  const { destination, activityId } = await params;
  const { template } = await searchParams;
  const activity = getActivity(activityId);

  if (!activity) {
    const backHref = `/trips/create/services/activities/${destination}/discover${template ? `?template=${template}` : ""}`;
    return (
      <AppShell>
        {/* Not a sample listing: it may be one this tab loaded from the backend. */}
        <BackendActivityDetail id={activityId} destinationId={destination} template={template} backHref={backHref} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <ActivityDetail destinationId={destination} activity={activity} template={template} />
    </AppShell>
  );
}
