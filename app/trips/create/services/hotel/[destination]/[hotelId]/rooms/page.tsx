import { AppShell } from "@/components/layout/app-shell";
import { BackendRoomSelection } from "@/components/trips/backend-listing-routes";
import { RoomSelection } from "@/components/trips/hotel/room-selection";
import { getHotel } from "@/lib/mock-hotel-catalog";

export default async function RoomSelectionRoute({
  params,
  searchParams,
}: {
  params: Promise<{ destination: string; hotelId: string }>;
  searchParams: Promise<{ template?: string }>;
}) {
  const { destination, hotelId } = await params;
  const { template } = await searchParams;
  const hotel = getHotel(hotelId);

  if (!hotel) {
    const backHref = `/trips/create/services/hotel/${destination}/results${template ? `?template=${template}` : ""}`;
    return (
      <AppShell>
        {/* Not a sample listing: it may be one this tab loaded from the backend. */}
        <BackendRoomSelection id={hotelId} destinationId={destination} template={template} backHref={backHref} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <RoomSelection destinationId={destination} hotel={hotel} template={template} />
    </AppShell>
  );
}
