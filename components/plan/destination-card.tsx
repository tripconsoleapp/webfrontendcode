import Image from "next/image";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/cn";
import { getDestinationImage, REGION_VISUALS, type VisualRegion } from "@/lib/plan/images";
import { FallbackVisual } from "@/components/plan/fallback-visual";
import type { Destination } from "@/lib/plan/types";

interface DestinationCardProps {
  destination: Destination;
  visualRegion: VisualRegion;
  placeCount: number;
  onClick: () => void;
}

/** A destination photo card — used by the "By destination" tab's grid. */
export function DestinationCard({ destination, visualRegion, placeCount, onClick }: DestinationCardProps) {
  const imageUrl = getDestinationImage(destination.id);
  const regionVisual = REGION_VISUALS[visualRegion];

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex aspect-[4/3] w-full flex-col justify-end overflow-hidden rounded-2xl border border-navy/10 text-left transition-colors hover:border-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 focus-visible:ring-offset-2"
    >
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={destination.name}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <FallbackVisual
          icon={MapPin}
          tintBg={regionVisual.tintBg}
          tintFg={regionVisual.tintFg}
          className="absolute inset-0"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-transparent" />

      <span
        className={cn(
          "absolute right-3 top-3 rounded-full px-2.5 py-1 font-body text-[11px] font-semibold uppercase tracking-wide",
          regionVisual.tintBg,
          regionVisual.tintFg
        )}
      >
        {regionVisual.label}
      </span>

      <div className="relative z-10 flex flex-col gap-1 p-4">
        <h3 className="flex items-baseline gap-1.5 font-heading text-lg font-bold text-white">
          {destination.name}
          <span
            className="text-xs font-normal text-white/60"
            style={{ fontFamily: '"Noto Sans Malayalam", var(--font-body)' }}
          >
            {destination.nameMl}
          </span>
        </h3>
        <span className="flex items-center gap-1 font-body text-xs text-white/80 tabular-nums">
          <MapPin size={12} />
          {placeCount} {placeCount === 1 ? "place" : "places"}
        </span>
      </div>
    </button>
  );
}
