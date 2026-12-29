"use client";

import { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Church,
  GraduationCap,
  Landmark,
  LayoutTemplate,
  Route,
  School,
  Ticket,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { JourneyTile } from "@/components/trips/journey-tile";
import { ChatControl, DestinationControl, ThemeControl } from "@/components/dashboard/plan-entry";
import { START_PHOTOS } from "@/lib/plan/start-photos";
import { useTripDraft } from "@/lib/plan/trip-draft";
import { ALL_TRIP_TYPES, TRIP_TYPE_LABELS, type Theme, type TripType } from "@/lib/plan/types";

const TRIP_TYPE_ICONS: Record<TripType, LucideIcon> = {
  school: School,
  college: GraduationCap,
  corporate: Briefcase,
  pilgrimage: Landmark,
  family: Users,
};

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 focus-visible:ring-offset-2";

type PanelKey = "chat" | "theme" | "destination";

const CARET_LEFT: Record<PanelKey, string> = {
  chat: "37.5%",
  theme: "62.5%",
  destination: "87.5%",
};

function TripTypePicker() {
  const { draft, setTripType } = useTripDraft();
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible">
      {ALL_TRIP_TYPES.map((type) => {
        const Icon = TRIP_TYPE_ICONS[type];
        const selected = draft.tripType === type;
        return (
          <button
            key={type}
            type="button"
            onClick={() => setTripType(type)}
            aria-pressed={selected}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-body text-sm font-medium transition-colors",
              selected
                ? "border-navy bg-navy text-white"
                : "border-navy/20 text-navy hover:border-navy hover:bg-navy/5",
              FOCUS_RING
            )}
          >
            <Icon size={14} />
            {TRIP_TYPE_LABELS[type]}
          </button>
        );
      })}
    </div>
  );
}

function ExpandablePanel({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div
      className="grid transition-[grid-template-rows] duration-200 ease-out"
      style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
    >
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}

function StripPill({
  icon: Icon,
  title,
  href,
  disabledLabel,
}: {
  icon: LucideIcon;
  title: string;
  href?: string;
  disabledLabel?: string;
}) {
  if (!href) {
    return (
      <span className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-navy/10 bg-white px-[18px] font-body text-[15px] font-medium text-navy/40">
        <Icon size={16} />
        {title}
        <span className="rounded-full bg-navy/5 px-2 py-0.5 font-body text-[11px] font-semibold uppercase tracking-wide text-navy/40">
          {disabledLabel}
        </span>
      </span>
    );
  }
  return (
    <Link
      href={href}
      className={cn(
        "group flex h-11 shrink-0 items-center gap-2 rounded-full border border-navy/20 bg-white px-[18px] font-body text-[15px] font-medium text-navy transition-colors hover:border-navy hover:bg-mint/25 focus-visible:border-navy focus-visible:bg-mint/25",
        FOCUS_RING
      )}
    >
      <Icon size={16} />
      {title}
      <ArrowRight
        size={14}
        className="transition-transform duration-200 group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5"
      />
    </Link>
  );
}

/**
 * The whole "Plan your next journey, your way." page body — a compact
 * header, one row of four equal tiles (Start from Scratch, Tell us what
 * you want, By theme, By destination), and a single-line strip of
 * secondary doors. Trip type is chosen once at the top and carried into
 * every option below.
 */
export function StartYourJourney() {
  const router = useRouter();
  const [expanded, setExpanded] = useState<PanelKey | null>(null);
  const desktopPanelId = useId();
  const chatMobileId = useId();
  const themeMobileId = useId();
  const destinationMobileId = useId();

  function toggle(key: PanelKey) {
    setExpanded((current) => (current === key ? null : key));
  }

  function goTheme(theme: Theme) {
    router.push(`/plan/explore?mode=theme&theme=${theme}`);
  }
  function goDestination(destinationId: string) {
    router.push(`/plan/explore?mode=destination&dest=${destinationId}`);
  }
  function goChat(message: string) {
    router.push(message ? `/plan/chat?m=${encodeURIComponent(message)}` : "/plan/chat");
  }

  function panelBody(key: PanelKey) {
    if (key === "chat") return <ChatControl onSubmit={goChat} />;
    if (key === "theme") return <ThemeControl onSelect={goTheme} />;
    return <DestinationControl onSelect={goDestination} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-lg">
          <p className="font-body text-sm font-semibold uppercase tracking-wide text-orange">Create your journey</p>
          <h1 className="mt-1 font-heading text-3xl font-bold leading-tight text-navy">
            Plan your next journey, <span className="font-serif italic text-navy">your way.</span>
          </h1>
          <p className="mt-1.5 font-body text-sm text-text-grey">
            Whichever way you start, your places go into one trip you can edit.
          </p>
        </div>
        <TripTypePicker />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-4 lg:gap-6">
        <JourneyTile
          imageUrl={START_PHOTOS.scratch.src}
          imageAlt={START_PHOTOS.scratch.alt}
          fallbackClassName={START_PHOTOS.scratch.fallbackClassName}
          label="10.0889° N, 77.0595° E"
          title="Start from Scratch"
          description="Build your trip from zero."
          accent
          priority
          href="/plan"
        />

        <JourneyTile
          imageUrl={START_PHOTOS.chat.src}
          imageAlt={START_PHOTOS.chat.alt}
          fallbackClassName={START_PHOTOS.chat.fallbackClassName}
          title="Tell us what you want"
          malayalam="ചാറ്റ്"
          description="In your own words, we turn it into a plan."
          badge="Fastest"
          expanded={expanded === "chat"}
          controlsId={`${desktopPanelId} ${chatMobileId}`}
          onToggle={() => toggle("chat")}
        />
        <div className="lg:hidden">
          <ExpandablePanel open={expanded === "chat"}>
            <div id={chatMobileId} className="mt-3 rounded-2xl border border-navy/10 bg-white p-4">
              {panelBody("chat")}
            </div>
          </ExpandablePanel>
        </div>

        <JourneyTile
          imageUrl={START_PHOTOS.theme.src}
          imageAlt={START_PHOTOS.theme.alt}
          fallbackClassName={START_PHOTOS.theme.fallbackClassName}
          title="By theme"
          malayalam="തീം"
          description="Pick the mood, we show the places."
          expanded={expanded === "theme"}
          controlsId={`${desktopPanelId} ${themeMobileId}`}
          onToggle={() => toggle("theme")}
        />
        <div className="lg:hidden">
          <ExpandablePanel open={expanded === "theme"}>
            <div id={themeMobileId} className="mt-3 rounded-2xl border border-navy/10 bg-white p-4">
              {panelBody("theme")}
            </div>
          </ExpandablePanel>
        </div>

        <JourneyTile
          imageUrl={START_PHOTOS.destination.src}
          imageAlt={START_PHOTOS.destination.alt}
          fallbackClassName={START_PHOTOS.destination.fallbackClassName}
          title="By destination"
          malayalam="സ്ഥലം"
          description="Already know where? Start from there."
          expanded={expanded === "destination"}
          controlsId={`${desktopPanelId} ${destinationMobileId}`}
          onToggle={() => toggle("destination")}
        />
        <div className="lg:hidden">
          <ExpandablePanel open={expanded === "destination"}>
            <div id={destinationMobileId} className="mt-3 rounded-2xl border border-navy/10 bg-white p-4">
              {panelBody("destination")}
            </div>
          </ExpandablePanel>
        </div>
      </div>

      <div className="relative hidden lg:block">
        {expanded && (
          <span
            aria-hidden="true"
            className="absolute -top-[7px] h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-l border-t border-navy/10 bg-white"
            style={{ left: CARET_LEFT[expanded] }}
          />
        )}
        <ExpandablePanel open={expanded !== null}>
          <div id={desktopPanelId} className="rounded-2xl border border-navy/10 bg-white p-6">
            {expanded && panelBody(expanded)}
          </div>
        </ExpandablePanel>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
        <span className="font-body text-xs font-semibold uppercase text-navy/60" style={{ letterSpacing: "0.08em" }}>
          Or start with
        </span>
        <div className="flex gap-3 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible">
          <StripPill icon={Route} title="Ready routes" href="/plan/explore?mode=routes" />
          <StripPill
            icon={Landmark}
            title="Plan a pilgrimage"
            href="/plan/explore?mode=theme&theme=pilgrimage&type=pilgrimage"
          />
          <StripPill icon={Ticket} title="Book a single service" href="/book/hotel" />
          <StripPill icon={LayoutTemplate} title="Use a template" href="/templates" />
          <StripPill icon={Church} title="Plan a pilgrimage trip" href="/pilgrimage" />
        </div>
      </div>
    </div>
  );
}
