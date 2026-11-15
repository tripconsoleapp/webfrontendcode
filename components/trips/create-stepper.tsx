"use client";

import { useEffect } from "react";
import { Check } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { useAuth } from "@/lib/auth-context";
import { getBasicsSummary, getDestinationsSummary, getTripRecord } from "@/lib/listing-draft";
import { saveDraftTrip } from "@/lib/user-trips";

const STEPS = ["Basics", "Destinations", "Services", "Itinerary", "Review"];

export function CreateStepper({ activeIndex }: { activeIndex: number }) {
  const shouldReduce = useReducedMotion();
  const { status, user } = useAuth();

  // Autosaves the in-progress trip into the organizer's own trip list on
  // every step of the builder (mount) and again right as they navigate
  // away (unmount, which catches the latest field values typed on this
  // step) — see lib/user-trips.ts. CreateStepper is the one component
  // mounted on every real builder step (Basics, Destinations, Services,
  // Review), so this is the single shared sync point rather than
  // duplicating the same effect on each page.
  useEffect(() => {
    function sync() {
      if (status !== "authenticated" || !user) return;
      const basics = getBasicsSummary();
      if (!basics || !basics.tripName) return;
      const trip = getTripRecord();
      if (trip.status !== "draft") return;
      const destinations = getDestinationsSummary();
      saveDraftTrip(user.userId, {
        id: trip.id,
        name: basics.tripName,
        location: destinations?.routeLabel || "Route not set yet",
        startDate: basics.startDate,
        endDate: basics.endDate,
        travelers: basics.participantCount,
        stepIndex: activeIndex,
      });
    }
    sync();
    return sync;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, status, user]);

  return (
    <div className="flex flex-col gap-2">
      <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
        Trip Creation &middot; Step {activeIndex + 1} of {STEPS.length}
      </p>
      <div className="flex w-full items-center">
        {STEPS.map((step, index) => (
          <div
            key={step}
            className={cn("flex items-center", index < STEPS.length - 1 && "flex-1")}
          >
            <div className="flex flex-col items-center gap-1.5">
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-body text-xs font-semibold transition-colors duration-300",
                  index < activeIndex
                    ? "bg-orange text-white"
                    : index === activeIndex
                      ? "bg-orange text-white ring-4 ring-orange/15"
                      : "bg-navy/10 text-text-grey"
                )}
              >
                {index < activeIndex ? <Check size={13} /> : index + 1}
              </span>
              <span
                className={cn(
                  "whitespace-nowrap font-body text-xs font-medium transition-colors duration-300",
                  index === activeIndex ? "text-navy" : "text-text-grey/70"
                )}
              >
                {step}
              </span>
            </div>
            {index < STEPS.length - 1 && (
              <div className="relative mx-2 h-px flex-1 bg-navy/10">
                <motion.div
                  className="absolute inset-y-0 left-0 bg-orange"
                  initial={{ width: 0 }}
                  animate={{ width: index < activeIndex ? "100%" : "0%" }}
                  transition={
                    shouldReduce
                      ? { duration: 0 }
                      : { duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: index * 0.05 }
                  }
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
