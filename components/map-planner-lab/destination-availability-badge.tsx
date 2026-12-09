"use client";

import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/cn";
import { getDestinationAvailability } from "@/lib/destination-availability";

/**
 * Map Planner Lab — Phase B of the Organizer-integration plan. Purely
 * informational: shows whether the EXISTING hotel/restaurant/activity
 * catalogs (lib/mock-hotel-catalog.ts etc.) already have inventory for a
 * selected destination, so the Organizer isn't surprised later in a real
 * Services step. Never blocks selecting a destination, never implies a
 * service is bookable when it isn't, and never matches a destination to
 * the wrong catalog entry — it reports exactly what
 * lib/destination-availability.ts's read-only lookup finds, nothing more.
 */
export function DestinationAvailabilityBadge({ destinationName }: { destinationName: string }) {
  const availability = getDestinationAvailability(destinationName);

  const items: { label: string; available: boolean }[] = [
    { label: "Hotels", available: availability.hotel },
    { label: "Dining", available: availability.restaurant },
    { label: "Activities", available: availability.activity },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {!availability.catalogMatch && (
        <span className="font-body text-[11px] text-text-grey">Not yet in the services catalog &mdash;</span>
      )}
      {items.map((item) => (
        <span
          key={item.label}
          className={cn(
            "flex items-center gap-1 rounded-full px-2 py-0.5 font-body text-[11px] font-medium",
            item.available ? "bg-mint/20 text-navy" : "bg-navy/5 text-navy/40"
          )}
        >
          {item.available ? <Check size={10} /> : <Minus size={10} />}
          {item.label}
        </span>
      ))}
    </div>
  );
}
