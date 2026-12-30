import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/60 focus-visible:ring-offset-2";

export interface JourneyTileProps {
  imageUrl: string | null;
  imageAlt: string;
  fallbackClassName: string;
  label?: string;
  title: string;
  malayalam?: string;
  description: string;
  badge?: string;
  /** Orange arrow accent — reserved for "Start from Scratch" only. */
  accent?: boolean;
  priority?: boolean;
  /** Link mode (Start from Scratch). Omit to render a toggle button instead. */
  href?: string;
  expanded?: boolean;
  controlsId?: string;
  onToggle?: () => void;
}

/**
 * One tile in the four-wide "ways to start" row on /trips/new. Desktop
 * shows a 260px photo card with a dark overlay; phone shows a compact
 * 88px horizontal row (photo left, text + arrow right) — both share the
 * same click target so the two markups never need separate state.
 */
export function JourneyTile({
  imageUrl,
  imageAlt,
  fallbackClassName,
  label,
  title,
  malayalam,
  description,
  badge,
  accent,
  priority,
  href,
  expanded,
  controlsId,
  onToggle,
}: JourneyTileProps) {
  const photo = imageUrl ? (
    <Image
      src={imageUrl}
      alt={imageAlt}
      fill
      priority={priority}
      sizes="(min-width: 1024px) 25vw, 88px"
      className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
    />
  ) : (
    <div className={cn("absolute inset-0", fallbackClassName)} />
  );

  const desktop = (
    <div className="relative hidden h-[260px] flex-col justify-end overflow-hidden rounded-2xl lg:flex">
      <div className="absolute inset-0 overflow-hidden">{photo}</div>
      <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/55 to-navy/10" />
      {label && (
        <span className="absolute left-5 top-5 font-body text-[11px] font-medium uppercase tracking-widest text-white/70">
          {label}
        </span>
      )}
      {badge && (
        <span className="absolute right-5 top-5 rounded-full bg-mint px-2.5 py-1 font-body text-[11px] font-semibold uppercase tracking-wide text-navy">
          {badge}
        </span>
      )}
      <div className="relative z-10 flex items-end justify-between gap-3 p-5">
        <div className="min-w-0">
          <h2 className="flex items-baseline gap-1.5 truncate font-heading text-lg font-bold text-white">
            {title}
            {malayalam && (
              <span
                className="text-xs font-normal text-white/60"
                style={{ fontFamily: '"Noto Sans Malayalam", var(--font-body)' }}
              >
                {malayalam}
              </span>
            )}
          </h2>
          <p className="truncate font-body text-sm text-white/80">{description}</p>
        </div>
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover:translate-x-0.5",
            accent ? "bg-orange text-white" : "bg-white text-navy"
          )}
        >
          <ArrowRight size={16} />
        </span>
      </div>
    </div>
  );

  const mobile = (
    <div className="flex h-[88px] items-center gap-3 rounded-2xl border border-navy/10 bg-white p-2 lg:hidden">
      <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl">{photo}</div>
      <div className="min-w-0 flex-1">
        <h2 className="flex items-baseline gap-1.5 truncate font-heading text-sm font-bold text-navy">
          {title}
          {malayalam && (
            <span
              className="text-xs font-normal text-text-grey"
              style={{ fontFamily: '"Noto Sans Malayalam", var(--font-body)' }}
            >
              {malayalam}
            </span>
          )}
        </h2>
        <p className="truncate font-body text-xs text-text-grey">{description}</p>
      </div>
      <ArrowRight
        size={16}
        className={cn("shrink-0 transition-transform duration-200 group-hover:translate-x-0.5", accent ? "text-orange" : "text-navy")}
      />
    </div>
  );

  if (href) {
    return (
      <Link href={href} className={cn("group block", FOCUS_RING)}>
        {desktop}
        {mobile}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-controls={controlsId}
      className={cn("group block w-full rounded-2xl text-left", FOCUS_RING)}
    >
      {desktop}
      {mobile}
    </button>
  );
}
