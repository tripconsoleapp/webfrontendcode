"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { getPlaces } from "@/lib/plan/data";
import { getPlaceImage, THEME_VISUALS } from "@/lib/plan/images";

/** Shared with the page's own bottom padding so the bar never covers the
 *  last row of cards — see explore-view.tsx. */
export const TRIP_BAR_HEIGHT = 88;

interface TripActionBarProps {
  cartIds: string[];
  roughDays: number | null;
}

export function TripActionBar({ cartIds, roughDays }: TripActionBarProps) {
  const visible = cartIds.length > 0;
  const thumbnailPlaces = getPlaces(cartIds.slice(0, 4));

  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-navy/10 bg-white shadow-[0_-4px_20px_rgba(45,62,80,0.1)] transition-transform duration-200",
        visible ? "translate-y-0" : "translate-y-full"
      )}
      style={{ minHeight: TRIP_BAR_HEIGHT }}
      aria-hidden={!visible}
    >
      <div className="mx-auto flex h-full max-w-[1200px] flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          {thumbnailPlaces.length > 0 && (
            <span className="flex -space-x-2">
              {thumbnailPlaces.map((place) => {
                const img = getPlaceImage(place.id);
                const visual = THEME_VISUALS[place.themes[0]];
                return img ? (
                  <span key={place.id} className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-white">
                    <Image src={img} alt={place.name} fill sizes="36px" className="object-cover" />
                  </span>
                ) : (
                  <span
                    key={place.id}
                    className={cn("h-9 w-9 rounded-full border-2 border-white", visual.tintBg)}
                    aria-hidden="true"
                  />
                );
              })}
            </span>
          )}
          <div>
            <p className="font-body text-sm font-semibold text-navy">
              {cartIds.length} {cartIds.length === 1 ? "place" : "places"} added
            </p>
            <p className="font-body text-xs text-text-grey tabular-nums">
              {roughDays ? `About ${roughDays} ${roughDays === 1 ? "day" : "days"}` : "Days not set"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-4">
          <Link href="/plan/cart" className="font-body text-sm font-medium text-navy underline-offset-2 hover:underline">
            View my trip
          </Link>
          <Link
            href="/plan/cart"
            className="flex items-center gap-1.5 rounded-full bg-orange px-5 py-2.5 font-body text-sm font-semibold text-white transition-colors hover:bg-orange/90"
          >
            Continue to trip details
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function AddedToTripToast({ show }: { show: boolean }) {
  return (
    <div
      className={cn(
        "fixed inset-x-0 z-50 flex justify-center px-4 transition-all duration-200",
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
      )}
      style={{ bottom: TRIP_BAR_HEIGHT + 12 }}
      aria-live="polite"
    >
      <div className="flex items-center gap-2 rounded-full bg-navy px-4 py-2.5 font-body text-sm text-white shadow-lg">
        Added to your trip.
        <Link href="/plan/cart" className="font-semibold underline underline-offset-2">
          View trip
        </Link>
      </div>
    </div>
  );
}
