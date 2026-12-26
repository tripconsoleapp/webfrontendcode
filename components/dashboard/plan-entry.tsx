"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, MapPin, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAuth } from "@/lib/auth-context";
import { DESTINATIONS, searchDestinations } from "@/lib/plan/data";
import { readDraftForUser } from "@/lib/plan/trip-draft";
import { THEME_LABELS, type Theme } from "@/lib/plan/types";

const THEME_CHIPS: Theme[] = ["cultural", "beach", "hill", "pilgrimage", "heritage", "nature"];
const POPULAR_DESTINATION_IDS = ["munnar", "kochi", "alappuzha", "wayanad"];

interface DraftSummary {
  places: number;
  days: number | null;
}

/** Reads this user's own /plan draft — see lib/plan/trip-draft.tsx, which
 *  keys storage per user so two accounts never see each other's draft
 *  here either. Returns null (no "Continue your draft" link) until the
 *  draft has at least one place. */
function readDraftSummary(userId: string): DraftSummary | null {
  const draft = readDraftForUser(userId);
  if (draft.cart.length === 0) return null;
  return { places: draft.cart.length, days: draft.roughDays };
}

function PanelHeading({ title, malayalam }: { title: string; malayalam: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <h3 className="font-serif text-xl text-navy">{title}</h3>
      <span
        className="text-sm font-light text-text-grey"
        style={{ fontFamily: '"Noto Sans Malayalam", var(--font-body)' }}
      >
        {malayalam}
      </span>
    </div>
  );
}

/** Flat-colour illustration slots. A real photo can replace any of these
 *  later by setting `imageSrc` in the relevant PANEL_IMAGES entry below —
 *  everything else about the panel stays the same either way. */
function WaveArt() {
  return (
    <svg viewBox="0 0 200 80" className="h-full w-full" preserveAspectRatio="none">
      <rect width="200" height="80" fill="var(--color-navy)" />
      <path d="M0 50 Q 25 30, 50 50 T 100 50 T 150 50 T 200 50" stroke="var(--color-mint)" strokeWidth="3" fill="none" opacity="0.8" />
      <path d="M0 64 Q 25 46, 50 64 T 100 64 T 150 64 T 200 64" stroke="var(--color-mint)" strokeWidth="2" fill="none" opacity="0.45" />
    </svg>
  );
}

function RouteArt() {
  return (
    <svg viewBox="0 0 200 80" className="h-full w-full" preserveAspectRatio="none">
      <rect width="200" height="80" fill="var(--color-mint)" />
      <path d="M20 65 Q 70 20, 110 45 T 175 20" stroke="var(--color-navy)" strokeWidth="2.5" strokeDasharray="6 6" fill="none" opacity="0.7" />
      <circle cx="20" cy="65" r="4" fill="var(--color-navy)" />
      <path d="M175 10 c7 0 12 5 12 11 c0 8 -12 18 -12 18 s-12 -10 -12 -18 c0 -6 5 -11 12 -11 z" fill="var(--color-navy)" />
    </svg>
  );
}

function ChatArt() {
  return (
    <svg viewBox="0 0 200 80" className="h-full w-full" preserveAspectRatio="none">
      <rect width="200" height="80" fill="var(--color-navy-800, #3d5268)" />
      <rect x="24" y="24" width="152" height="12" rx="6" fill="var(--color-mint)" opacity="0.85" />
      <rect x="24" y="44" width="110" height="12" rx="6" fill="var(--color-mint)" opacity="0.55" />
      <rect x="24" y="64" width="70" height="8" rx="4" fill="var(--color-mint)" opacity="0.35" />
    </svg>
  );
}

interface PanelImageConfig {
  imageSrc?: string;
  illustration: "wave" | "route" | "chat";
}

/** Set `imageSrc` here once a real photo exists for a panel — everything
 *  else (layout, links, copy) is unaffected either way. */
const PANEL_IMAGES: Record<"theme" | "destination" | "chat", PanelImageConfig> = {
  theme: { illustration: "wave" },
  destination: { illustration: "route" },
  chat: { illustration: "chat" },
};

function PanelImageSlot({ config, alt }: { config: PanelImageConfig; alt: string }) {
  if (config.imageSrc) {
    return (
      <div className="relative h-20 w-full overflow-hidden rounded-t-[20px]">
        <Image src={config.imageSrc} alt={alt} fill sizes="400px" className="object-cover" />
      </div>
    );
  }
  const Art = config.illustration === "wave" ? WaveArt : config.illustration === "route" ? RouteArt : ChatArt;
  return (
    <div className="h-20 w-full overflow-hidden rounded-t-[20px]" role="img" aria-label={alt}>
      <Art />
    </div>
  );
}

function ThemePanel() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[20px] border border-navy/10">
      <Link href="/plan?mode=theme" className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy">
        <PanelImageSlot config={PANEL_IMAGES.theme} alt="" />
        <div className="px-5 pt-4">
          <PanelHeading title="By theme" malayalam="തീം" />
        </div>
      </Link>

      <div className="flex flex-1 flex-col px-5 pb-5">
        <p className="mt-1 text-sm text-text-grey">Pick the mood, we show the places.</p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {THEME_CHIPS.map((theme, i) => (
            <Link
              key={theme}
              href={`/plan?mode=theme&theme=${theme}`}
              className={cn(
                "rounded-full border border-navy/20 px-3.5 py-1.5 font-medium text-navy transition-colors hover:border-navy hover:bg-navy/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy",
                i % 3 === 0 ? "text-base" : "text-sm"
              )}
            >
              {THEME_LABELS[theme]}
            </Link>
          ))}
        </div>

        <Link
          href="/plan?mode=theme"
          className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-medium text-navy hover:underline"
        >
          Browse by theme
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

function DestinationPanel() {
  const [query, setQuery] = useState("");
  const results = useMemo(() => (query.trim() ? searchDestinations(query).slice(0, 5) : []), [query]);
  const popular = useMemo(
    () => POPULAR_DESTINATION_IDS.map((id) => DESTINATIONS.find((d) => d.id === id)).filter((d): d is NonNullable<typeof d> => Boolean(d)),
    []
  );

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[20px] border border-navy/10">
      <Link href="/plan?mode=destination" className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy">
        <PanelImageSlot config={PANEL_IMAGES.destination} alt="" />
        <div className="px-5 pt-4">
          <PanelHeading title="By destination" malayalam="സ്ഥലം" />
        </div>
      </Link>

      <div className="flex flex-1 flex-col px-5 pb-5">
        <div className="relative mt-3">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-grey" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Where to? Munnar, Wayanad, Kovalam"
            className="w-full rounded-xl border border-navy/15 py-2.5 pl-9 pr-3 text-sm text-navy outline-none focus:border-navy"
          />
        </div>

        {results.length > 0 && (
          <div className="mt-2 border border-navy/10">
            {results.map((dest) => (
              <Link
                key={dest.id}
                href={`/plan?mode=destination&dest=${dest.id}`}
                className="flex items-center gap-2 border-b border-navy/10 px-3 py-2.5 text-sm text-navy last:border-b-0 hover:bg-navy/5"
              >
                <MapPin size={14} className="shrink-0 text-text-grey" />
                {dest.name}
              </Link>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {popular.map((dest) => (
            <Link
              key={dest.id}
              href={`/plan?mode=destination&dest=${dest.id}`}
              className="rounded-full border border-navy/20 px-3.5 py-1.5 text-sm font-medium text-navy transition-colors hover:border-navy hover:bg-navy/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
            >
              {dest.name}
            </Link>
          ))}
        </div>

        <Link
          href="/plan?mode=destination"
          className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-medium text-navy hover:underline"
        >
          Browse by destination
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

function ChatPanel() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[20px] border border-navy/10">
      <PanelImageSlot config={PANEL_IMAGES.chat} alt="" />
      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <PanelHeading title="Tell us what you want" malayalam="ചാറ്റ്" />
        <p className="mt-1 text-sm text-text-grey">In your own words — we&apos;ll turn it into a plan.</p>

        <textarea
          disabled
          placeholder="3 days, 40 students, Munnar, ₹1500 per head"
          rows={3}
          className="mt-4 w-full cursor-not-allowed resize-none rounded-xl border border-navy/10 bg-navy/[0.03] px-4 py-3 text-sm text-text-grey placeholder:text-text-grey/70 outline-none"
        />

        <button
          type="button"
          disabled
          title="Chat planner coming soon"
          className="mt-4 w-full cursor-not-allowed rounded-full bg-navy/15 px-5 py-2.5 text-sm font-medium text-navy/50"
        >
          Chat planner coming soon
        </button>
      </div>
    </div>
  );
}

export function PlanEntry() {
  const { user } = useAuth();
  const draftSummary = user ? readDraftSummary(user.userId) : null;

  return (
    <section>
      <h2 className="font-serif text-2xl text-navy">Plan a trip</h2>
      <p className="mt-1.5 text-text-grey">Start from a theme, a place, or just tell us what you want.</p>

      <div className="mt-6 grid grid-cols-1 items-stretch gap-4 lg:grid-cols-3">
        <ThemePanel />
        <DestinationPanel />
        <ChatPanel />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <Link href="/plan?type=pilgrimage" className="font-medium text-navy hover:underline">
          Pilgrimage trip
        </Link>
        {draftSummary && (
          <>
            <span className="text-navy/20">&middot;</span>
            <Link href="/plan/cart" className="font-medium text-navy hover:underline">
              Continue your draft
              <span className="ml-1 font-normal text-text-grey tabular-nums">
                ({draftSummary.places} {draftSummary.places === 1 ? "place" : "places"}
                {draftSummary.days ? `, ${draftSummary.days} ${draftSummary.days === 1 ? "day" : "days"}` : ""})
              </span>
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
