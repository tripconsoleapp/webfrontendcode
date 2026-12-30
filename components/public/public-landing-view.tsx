"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Briefcase,
  Flower2,
  GraduationCap,
  MapPin,
  MessageCircle,
  School,
  Search,
  Send,
  Users,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useAuth } from "@/lib/auth-context";
import { buttonVariants } from "@/components/ui/button";
import { DESTINATIONS, ROUTES, getPlaces, searchDestinations } from "@/lib/plan/data";
import { ALL_THEMES, THEME_LABELS, TRIP_TYPE_LABELS, type Theme, type TripType } from "@/lib/plan/types";
import { LANDING_PHOTOS, partnerLogos, partnersConfirmed, type LandingPhotoSlot } from "@/lib/plan/landing-config";

const POPULAR_DESTINATION_IDS = ["munnar", "kochi", "alappuzha", "wayanad"];

const WHO_IT_IS_FOR: { type: TripType; icon: typeof School; sentence: string }[] = [
  {
    type: "school",
    icon: School,
    sentence: "Boys' and girls' room splits, staff supervision ratios, and a teacher-facing itinerary your principal can sign off on.",
  },
  {
    type: "college",
    icon: GraduationCap,
    sentence: "Hill treks, backwaters, heritage walks — themed trips priced per head so the class fund stretches further.",
  },
  {
    type: "corporate",
    icon: Briefcase,
    sentence: "Offsite-ready itineraries with single or twin rooms, AC transport, and an itemised estimate your finance team can approve.",
  },
  {
    type: "pilgrimage",
    icon: Flower2,
    sentence: "Darshan timing notes and dress-code reminders, with routes built around temple hours, not tourist hours.",
  },
  {
    type: "family",
    icon: Users,
    sentence: "Mixed-age itineraries at a slower pace, family room sharing, and activities that work for kids and grandparents alike.",
  },
];

const HOW_IT_WORKS = [
  { title: "Choose a place or theme", detail: "Start from a destination you already have in mind, or a theme — hill, beach, heritage, pilgrimage." },
  { title: "See your route and days", detail: "We lay out the stops in order and estimate how many days the trip needs." },
  { title: "Get an itemised estimate", detail: "Stay, transport, food and activities, each shown separately — not one bundled number." },
  { title: "Send a request and pay the advance", detail: "A Trip.Console organiser confirms pricing with real partners; you pay the advance once it's confirmed." },
];

function KasavuDivider() {
  return (
    <div
      aria-hidden="true"
      className="h-2 w-full"
      style={{ backgroundColor: "#FBF3DF", borderTop: "1px solid #C7A030", borderBottom: "1px solid #C7A030" }}
    />
  );
}

function PhotoSlot({ slot, className }: { slot: LandingPhotoSlot; className?: string }) {
  if (slot.src) {
    // eslint-disable-next-line @next/next/no-img-element -- a config-driven slot that's null today; swap for next/image once a real source exists.
    return <img src={slot.src} alt={slot.alt} className={cn("object-cover", className)} />;
  }
  return <div aria-hidden={!slot.alt} role={slot.alt ? "img" : undefined} aria-label={slot.alt || undefined} className={cn(slot.fallbackClassName, className)} />;
}

export function PublicLandingView() {
  const router = useRouter();
  const { status } = useAuth();
  const [destQuery, setDestQuery] = useState("");
  const [chatMessage, setChatMessage] = useState("");

  const destResults = useMemo(
    () => (destQuery.trim() ? searchDestinations(destQuery).slice(0, 5) : []),
    [destQuery]
  );
  const popularDestinations = useMemo(
    () => POPULAR_DESTINATION_IDS.map((id) => DESTINATIONS.find((d) => d.id === id)).filter((d): d is NonNullable<typeof d> => Boolean(d)),
    []
  );
  const featuredRoutes = useMemo(() => ROUTES.slice(0, 3), []);

  function goOrLogin(path: string) {
    if (status === "authenticated") {
      router.push(path);
    } else {
      router.push(`/login?returnTo=${encodeURIComponent(path)}`);
    }
  }

  function goTheme(theme: Theme) {
    goOrLogin(`/plan/explore?mode=theme&theme=${theme}`);
  }

  function goDestination(destId: string) {
    goOrLogin(`/plan/explore?mode=destination&dest=${destId}`);
  }

  function goChat() {
    const trimmed = chatMessage.trim();
    goOrLogin(trimmed ? `/plan/chat?m=${encodeURIComponent(trimmed)}` : "/plan/chat");
  }

  return (
    <div className="flex flex-col">
      {/* ---------------------------------------------------------------- */}
      {/* Top */}
      {/* ---------------------------------------------------------------- */}
      <header className="border-b border-navy/10 px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <span className="font-heading text-lg font-bold text-navy">Trip.Console</span>
          <div className="flex items-center gap-3">
            <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              Log in
            </Link>
            <button type="button" onClick={() => goOrLogin("/plan")} className={buttonVariants({ variant: "accent", size: "sm" })}>
              Start planning
            </button>
          </div>
        </div>
      </header>

      <section className="px-4 pb-10 pt-12 sm:px-6 sm:pt-16">
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <h1 className="font-serif text-4xl leading-tight text-navy sm:text-5xl">
              Plan a group trip across Kerala, in one place.
            </h1>
            <p className="mt-4 max-w-prose text-lg text-text-grey">
              Schools, colleges, companies, pilgrim groups and families — pick a place or a theme, see the route and an
              itemised estimate, then send a request. A Trip.Console organiser takes it from there.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/login" className={buttonVariants({ variant: "outline", size: "lg" })}>
                Log in
              </Link>
              <button type="button" onClick={() => goOrLogin("/plan")} className={buttonVariants({ variant: "accent", size: "lg" })}>
                Start planning
              </button>
            </div>
          </div>
          <PhotoSlot slot={LANDING_PHOTOS.hero} className="h-56 w-full sm:h-72" />
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Three doors */}
      {/* ---------------------------------------------------------------- */}
      <section className="px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-2xl font-semibold text-navy">Three ways to start</h2>
          <p className="mt-1.5 text-text-grey">However you already think about the trip, we meet you there.</p>

          <div className="mt-6 grid grid-cols-1 items-stretch gap-4 lg:grid-cols-3">
            {/* Door 1: theme chips */}
            <div className="flex flex-col overflow-hidden rounded-[20px] border border-navy/10">
              <PhotoSlot slot={LANDING_PHOTOS.doorTheme} className="h-16 w-full" />
              <div className="flex flex-1 flex-col px-5 py-4">
                <h3 className="text-lg font-semibold text-navy">By theme</h3>
                <p className="mt-1 text-sm text-text-grey">Pick the mood, we show the places.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {ALL_THEMES.map((theme) => (
                    <button
                      key={theme}
                      type="button"
                      onClick={() => goTheme(theme)}
                      className="rounded-full border border-navy/20 px-3.5 py-1.5 text-sm font-medium text-navy transition-colors hover:border-navy hover:bg-navy/5"
                    >
                      {THEME_LABELS[theme]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Door 2: destination search */}
            <div className="flex flex-col overflow-hidden rounded-[20px] border border-navy/10">
              <PhotoSlot slot={LANDING_PHOTOS.doorDestination} className="h-16 w-full" />
              <div className="flex flex-1 flex-col px-5 py-4">
                <h3 className="text-lg font-semibold text-navy">By destination</h3>
                <p className="mt-1 text-sm text-text-grey">Already know where — start from there.</p>
                <div className="relative mt-4">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-grey" />
                  <input
                    value={destQuery}
                    onChange={(e) => setDestQuery(e.target.value)}
                    placeholder="Munnar, Wayanad, Kovalam…"
                    className="w-full rounded-xl border border-navy/15 py-2.5 pl-9 pr-3 text-sm text-navy outline-none focus:border-navy"
                  />
                </div>
                {destResults.length > 0 ? (
                  <div className="mt-2 border border-navy/10">
                    {destResults.map((dest) => (
                      <button
                        key={dest.id}
                        type="button"
                        onClick={() => goDestination(dest.id)}
                        className="flex w-full items-center gap-2 border-b border-navy/10 px-3 py-2.5 text-left text-sm text-navy last:border-b-0 hover:bg-navy/5"
                      >
                        <MapPin size={14} className="shrink-0 text-text-grey" />
                        {dest.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {popularDestinations.map((dest) => (
                      <button
                        key={dest.id}
                        type="button"
                        onClick={() => goDestination(dest.id)}
                        className="rounded-full border border-navy/20 px-3.5 py-1.5 text-sm font-medium text-navy transition-colors hover:border-navy hover:bg-navy/5"
                      >
                        {dest.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Door 3: chat planner */}
            <div className="flex flex-col overflow-hidden rounded-[20px] border border-navy/10">
              <PhotoSlot slot={LANDING_PHOTOS.doorChat} className="h-16 w-full" />
              <div className="flex flex-1 flex-col px-5 py-4">
                <h3 className="text-lg font-semibold text-navy">Tell us what you want</h3>
                <p className="mt-1 text-sm text-text-grey">In your own words — we turn it into a plan.</p>
                <textarea
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      goChat();
                    }
                  }}
                  placeholder="3 days, 40 students, Munnar, ₹1,500 per head"
                  rows={3}
                  className="mt-4 w-full resize-none rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3 text-sm text-navy placeholder:text-text-grey/70 outline-none focus:border-navy focus:bg-white focus:ring-2 focus:ring-navy/10"
                />
                <button
                  type="button"
                  onClick={goChat}
                  className="mt-4 flex items-center justify-center gap-1.5 rounded-full bg-navy px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy/90"
                >
                  <Send size={14} />
                  Ask the chat planner
                </button>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-text-grey">
                  <MessageCircle size={12} />
                  Not available without a live plan? We&apos;ll say so plainly and point you to themes or destinations instead.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <KasavuDivider />

      {/* ---------------------------------------------------------------- */}
      {/* Who it is for */}
      {/* ---------------------------------------------------------------- */}
      <section className="px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-2xl font-semibold text-navy">Who it is for</h2>
          <div className="mt-6 flex flex-col divide-y divide-navy/10 border-t border-navy/10">
            {WHO_IT_IS_FOR.map(({ type, icon: Icon, sentence }) => (
              <div key={type} className="flex items-start gap-4 py-4">
                <Icon size={20} className="mt-0.5 shrink-0 text-orange" />
                <div>
                  <p className="text-base font-semibold text-navy">{TRIP_TYPE_LABELS[type]}</p>
                  <p className="mt-1 max-w-prose text-sm text-text-grey">{sentence}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* How it works */}
      {/* ---------------------------------------------------------------- */}
      <section className="px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-2xl font-semibold text-navy">How it works</h2>
          <ol className="mt-6 flex flex-col">
            {HOW_IT_WORKS.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-navy text-sm font-semibold tabular-nums text-navy">
                    {i + 1}
                  </span>
                  {i < HOW_IT_WORKS.length - 1 && <span className="w-px flex-1 bg-navy/15" />}
                </div>
                <div className="pb-8">
                  <p className="pt-1 text-base font-semibold text-navy">{step.title}</p>
                  <p className="mt-1 max-w-prose text-sm text-text-grey">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <KasavuDivider />

      {/* ---------------------------------------------------------------- */}
      {/* Ready routes */}
      {/* ---------------------------------------------------------------- */}
      <section className="px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-2xl font-semibold text-navy">Ready-made routes</h2>
          <p className="mt-1.5 text-text-grey">Curated itineraries you can adopt in one click once you&apos;re in.</p>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {featuredRoutes.map((route) => {
              const stops = getPlaces(route.placeIds);
              return (
                <div key={route.id} className="flex flex-col overflow-hidden rounded-[20px] border border-navy/10">
                  <PhotoSlot slot={LANDING_PHOTOS.routes} className="h-20 w-full" />
                  <div className="flex flex-1 flex-col px-5 py-4">
                    <h3 className="text-base font-semibold text-navy">{route.title}</h3>
                    <p className="mt-1 text-sm tabular-nums text-text-grey">
                      {route.days} {route.days === 1 ? "day" : "days"} · {stops.length} {stops.length === 1 ? "stop" : "stops"}
                    </p>
                    <p className="mt-2 text-sm text-text-grey">{stops.map((p) => p.name).join(" → ")}</p>
                    <button
                      type="button"
                      onClick={() => goOrLogin("/plan/explore?mode=routes")}
                      className="mt-auto pt-4 text-left text-sm font-medium text-navy hover:underline"
                    >
                      See this route
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Trust line */}
      {/* ---------------------------------------------------------------- */}
      <section className="px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-5xl border-t border-navy/10 pt-8">
          <p className="max-w-prose text-text-grey">
            Every estimate on Trip.Console breaks stay, transport, food and activities down individually — nothing is
            bundled into one vague number. Figures that aren&apos;t a confirmed partner rate are always labelled
            &ldquo;Estimate&rdquo;.
          </p>
          {partnersConfirmed && (
            <div className="mt-5 flex flex-wrap items-center gap-6">
              <span className="text-xs font-semibold uppercase tracking-wide text-text-grey">In partnership with</span>
              {partnerLogos.map((logo) => (
                // eslint-disable-next-line @next/next/no-img-element -- small, fixed partner mark; not worth next/image's config for a logo row.
                <img key={logo.id} src={logo.src} alt={logo.name} className="h-8 w-auto grayscale" />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Footer */}
      {/* ---------------------------------------------------------------- */}
      <footer className="border-t border-navy/10 px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-text-grey">&copy; {new Date().getFullYear()} Trip.Console</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <Link href="/about" className="font-medium text-navy hover:underline">
              About
            </Link>
            <Link href="/contact" className="font-medium text-navy hover:underline">
              Contact
            </Link>
            <Link href="/plan" className="font-medium text-navy hover:underline">
              Open the planner
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
