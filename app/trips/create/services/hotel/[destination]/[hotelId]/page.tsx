import { AppShell } from "@/components/layout/app-shell";
import { BackendHotelDetail } from "@/components/trips/backend-listing-routes";
import { HotelDetail } from "@/components/trips/hotel/hotel-detail";
import { getHotel } from "@/lib/mock-hotel-catalog";

export default async function HotelDetailRoute({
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
        <BackendHotelDetail id={hotelId} destinationId={destination} template={template} backHref={backHref} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <HotelDetail destinationId={destination} hotel={hotel} template={template} />
    </AppShell>
  );
}
