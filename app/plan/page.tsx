"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  GraduationCap,
  School,
  Briefcase,
  Flower2,
  Users as UsersIcon,
  Compass,
  MapPin,
  MessageCircle,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useTripDraft } from "@/lib/plan/trip-draft";
import { TRIP_TYPE_LABELS, type TripType } from "@/lib/plan/types";

const TRIP_TYPE_OPTIONS: { value: TripType; icon: typeof School }[] = [
  { value: "school", icon: School },
  { value: "college", icon: GraduationCap },
  { value: "corporate", icon: Briefcase },
  { value: "pilgrimage", icon: Flower2 },
  { value: "family", icon: UsersIcon },
];

function isTripType(value: string | null): value is TripType {
  return value !== null && value in TRIP_TYPE_LABELS;
}

/** Builds the /plan/explore query string, carrying theme/dest/q straight
 *  through unchanged — this page never interprets them, it only forwards
 *  what the dashboard (or any other /plan?... link) already set. */
function exploreQueryString(searchParams: URLSearchParams, mode: "theme" | "destination"): string {
  const qs = new URLSearchParams();
  qs.set("mode", mode);
  for (const key of ["theme", "dest", "q"]) {
    const value = searchParams.get(key);
    if (value) qs.set(key, value);
  }
  return qs.toString();
}

function PlanLandingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { draft, setTripType } = useTripDraft();

  const typeParam = searchParams.get("type");
  const modeParam = searchParams.get("mode");
  const effectiveTripType: TripType | null = isTripType(typeParam) ? typeParam : draft.tripType;

  // Persists a valid ?type= into the shared draft so later /plan pages
  // (details, etc.) see it too. The *rendering* decision below never
  // waits on this — it reads the URL directly via effectiveTripType, so
  // there's no flash of the "who" step while this effect catches up.
  useEffect(() => {
    if (isTripType(typeParam)) setTripType(typeParam);
  }, [typeParam, setTripType]);

  // ?mode= means a dashboard panel (or a chip within one) already chose
  // how to start — skip the three doors entirely and forward straight to
  // /plan/explore, carrying theme/dest/q through unchanged.
  useEffect(() => {
    if (modeParam === "theme" || modeParam === "destination") {
      router.replace(`/plan/explore?${exploreQueryString(searchParams, modeParam)}`);
    }
  }, [modeParam, searchParams, router]);

  const [stepOverride, setStepOverride] = useState<"who" | "doors" | null>(null);
  const step = stepOverride ?? (effectiveTripType ? "doors" : "who");
  const atDoors = step === "doors";

  function chooseTripType(value: TripType) {
    setTripType(value);
    setStepOverride("doors");
  }

  // A redirect to /plan/explore is pending — render nothing rather than
  // flashing the "who"/doors screen first.
  if (modeParam === "theme" || modeParam === "destination") return null;

  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      {!atDoors ? (
        <div>
          <h1 className="text-3xl font-semibold text-navy">Who is travelling?</h1>
          <p className="mt-2 text-text-grey">
            This decides a few defaults later — like how much driving we allow per day.
          </p>

          <div className="mt-8 flex flex-col gap-3">
            {TRIP_TYPE_OPTIONS.map(({ value, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => chooseTripType(value)}
                className="flex items-center gap-4 border border-navy/15 px-5 py-4 text-left transition-colors hover:border-navy hover:bg-navy/5"
              >
                <Icon size={20} className="shrink-0 text-navy" />
                <span className="text-base font-medium text-navy">
                  {TRIP_TYPE_LABELS[value]}
                </span>
                <ChevronRight size={18} className="ml-auto shrink-0 text-text-grey" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <h1 className="text-3xl font-semibold text-navy">
            Planning a {effectiveTripType ? TRIP_TYPE_LABELS[effectiveTripType].toLowerCase() : ""} trip
          </h1>
          <p className="mt-2 text-text-grey">How would you like to start?</p>

          <div className="mt-8 flex flex-col gap-4">
            <button
              type="button"
              onClick={() => router.push(`/plan/explore?${exploreQueryString(searchParams, "theme")}`)}
              className="flex items-start gap-4 border border-navy/15 px-5 py-5 text-left transition-colors hover:border-navy hover:bg-navy/5"
            >
              <Compass size={22} className="mt-0.5 shrink-0 text-orange" />
              <span>
                <span className="block text-base font-semibold text-navy">Choose a theme</span>
                <span className="mt-1 block text-sm text-text-grey">
                  Beaches, hills, heritage, pilgrimage — pick what the group likes.
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => router.push(`/plan/explore?${exploreQueryString(searchParams, "destination")}`)}
              className="flex items-start gap-4 border border-navy/15 px-5 py-5 text-left transition-colors hover:border-navy hover:bg-navy/5"
            >
              <MapPin size={22} className="mt-0.5 shrink-0 text-orange" />
              <span>
                <span className="block text-base font-semibold text-navy">Choose a destination</span>
                <span className="mt-1 block text-sm text-text-grey">
                  Already know where — Munnar, Kochi, Wayanad — start from there.
                </span>
              </span>
            </button>

            <div
              className={cn(
                "flex items-start gap-4 border border-navy/10 px-5 py-5 text-left opacity-50"
              )}
              aria-disabled="true"
            >
              <MessageCircle size={22} className="mt-0.5 shrink-0 text-navy" />
              <span>
                <span className="block text-base font-semibold text-navy">Tell us what you want</span>
                <span className="mt-1 block text-sm text-text-grey">
                  Chat planner coming soon
                </span>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStepOverride("who")}
            className="mt-6 text-sm text-text-grey underline-offset-2 hover:underline"
          >
            Change who&apos;s travelling
          </button>
        </div>
      )}
    </main>
  );
}

export default function PlanLandingPage() {
  return (
    <Suspense fallback={null}>
      <PlanLandingContent />
    </Suspense>
  );
}
