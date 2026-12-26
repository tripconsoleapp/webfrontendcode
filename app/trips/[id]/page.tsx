import { AppShell } from "@/components/layout/app-shell";
import { SubmittedTripStatus } from "@/components/trips/submitted-trip-status";

export default async function TripStatusRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <AppShell>
      <SubmittedTripStatus tripId={id} />
    </AppShell>
  );
}
