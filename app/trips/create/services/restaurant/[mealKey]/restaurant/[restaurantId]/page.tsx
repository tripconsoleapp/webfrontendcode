import { AppShell } from "@/components/layout/app-shell";
import { BackendRestaurantDetail } from "@/components/trips/backend-listing-routes";
import { RestaurantDetail } from "@/components/trips/meals/restaurant-detail";
import { getRestaurant } from "@/lib/mock-restaurant-catalog";

export default async function RestaurantDetailRoute({
  params,
  searchParams,
}: {
  params: Promise<{ mealKey: string; restaurantId: string }>;
  searchParams: Promise<{ template?: string }>;
}) {
  const { mealKey, restaurantId } = await params;
  const { template } = await searchParams;
  const restaurant = getRestaurant(restaurantId);

  if (!restaurant) {
    const backHref = `/trips/create/services/restaurant/${mealKey}/restaurants${template ? `?template=${template}` : ""}`;
    return (
      <AppShell>
        {/* Not a sample listing: it may be one this tab loaded from the backend. */}
        <BackendRestaurantDetail id={restaurantId} mealKey={mealKey} template={template} backHref={backHref} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <RestaurantDetail mealKey={mealKey} restaurant={restaurant} template={template} />
    </AppShell>
  );
}
