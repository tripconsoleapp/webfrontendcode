"use client";

/**
 * Detail, room and booking pages for a listing the planner loaded from the
 * backend. Their server routes only know the sample catalogs, so when an id
 * isn't one of those they render one of these, which finds the listing in
 * this tab's backend-listing cache (lib/backend-listing-cache.ts).
 */
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ActivityConfigure } from "@/components/trips/activities/activity-configure";
import { ActivityDetail } from "@/components/trips/activities/activity-detail";
import { HotelDetail } from "@/components/trips/hotel/hotel-detail";
import { RoomSelection } from "@/components/trips/hotel/room-selection";
import { RestaurantDetail } from "@/components/trips/meals/restaurant-detail";
import { findBackendListing, type BackendListingKind } from "@/lib/backend-listing-cache";
import type { Activity } from "@/lib/mock-activity-catalog";
import type { Hotel } from "@/lib/mock-hotel-catalog";
import type { Restaurant } from "@/lib/mock-restaurant-catalog";

type Item<K extends BackendListingKind> = K extends "hotel" ? Hotel : K extends "restaurant" ? Restaurant : Activity;

const NOUN: Record<BackendListingKind, string> = { hotel: "hotel", restaurant: "restaurant", activity: "activity" };

function useCachedListing<K extends BackendListingKind>(kind: K, id: string) {
  // undefined: not looked yet (first render matches the server); null: not found.
  const [item, setItem] = useState<Item<K> | null | undefined>(undefined);
  useEffect(() => {
    // sessionStorage is only readable after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItem((findBackendListing(kind, id) as Item<K> | undefined) ?? null);
  }, [kind, id]);
  return item;
}

function Gate<K extends BackendListingKind>({
  kind,
  id,
  backHref,
  children,
}: {
  kind: K;
  id: string;
  backHref: string;
  children: (item: Item<K>) => ReactNode;
}) {
  const item = useCachedListing(kind, id);
  if (item === undefined) return <div className="h-64 animate-pulse rounded-2xl bg-navy/[0.03]" />;
  if (item === null) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-navy/[0.02] px-6 py-16 text-center">
        <p className="font-heading text-base font-semibold text-navy">We couldn&rsquo;t load this {NOUN[kind]}.</p>
        <Link href={backHref} className="font-body text-sm font-semibold text-orange underline underline-offset-2">
          Back to results
        </Link>
      </div>
    );
  }
  return <>{children(item)}</>;
}

type RouteProps = { id: string; destinationId: string; template?: string; backHref: string };

export function BackendHotelDetail({ id, destinationId, template, backHref }: RouteProps) {
  return (
    <Gate kind="hotel" id={id} backHref={backHref}>
      {(hotel) => <HotelDetail destinationId={destinationId} hotel={hotel} template={template} />}
    </Gate>
  );
}

export function BackendRoomSelection({ id, destinationId, template, backHref }: RouteProps) {
  return (
    <Gate kind="hotel" id={id} backHref={backHref}>
      {(hotel) => <RoomSelection destinationId={destinationId} hotel={hotel} template={template} />}
    </Gate>
  );
}

export function BackendRestaurantDetail({ id, mealKey, template, backHref }: Omit<RouteProps, "destinationId"> & { mealKey: string }) {
  return (
    <Gate kind="restaurant" id={id} backHref={backHref}>
      {(restaurant) => <RestaurantDetail mealKey={mealKey} restaurant={restaurant} template={template} />}
    </Gate>
  );
}

export function BackendActivityDetail({ id, destinationId, template, backHref }: RouteProps) {
  return (
    <Gate kind="activity" id={id} backHref={backHref}>
      {(activity) => <ActivityDetail destinationId={destinationId} activity={activity} template={template} />}
    </Gate>
  );
}

export function BackendActivityConfigure({ id, destinationId, template, backHref }: RouteProps) {
  return (
    <Gate kind="activity" id={id} backHref={backHref}>
      {(activity) => <ActivityConfigure destinationId={destinationId} activity={activity} template={template} />}
    </Gate>
  );
}
