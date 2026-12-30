"use client";

import Image from "next/image";
import { Check, Clock, GraduationCap, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { getPlaceImage, THEME_VISUALS } from "@/lib/plan/images";
import { monthRangeLabel } from "@/lib/plan/months";
import type { Place } from "@/lib/plan/types";
import { THEME_LABELS } from "@/lib/plan/types";
import { FallbackVisual } from "@/components/plan/fallback-visual";

interface PlaceCardProps {
  place: Place;
  inCart: boolean;
  onAdd: () => void;
  onRemove: () => void;
  /** Reveals a "Unverified data" note for unverified records — set via
   *  /plan/explore?internal=1, never shown in the public view. */
  internal?: boolean;
}

/** A single place as a photo card — used by the "By theme" and "By
 *  destination" tabs' grids on /plan/explore. */
export function PlaceCard({ place, inCart, onAdd, onRemove, internal = false }: PlaceCardProps) {
  const imageUrl = getPlaceImage(place.id);
  const primaryVisual = THEME_VISUALS[place.themes[0]];

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border bg-white transition-colors",
        inCart ? "border-2 border-mint" : "border border-navy/10"
      )}
    >
      <div className="group relative aspect-[16/10] w-full overflow-hidden">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={place.name}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <FallbackVisual
            icon={primaryVisual.icon}
            tintBg={primaryVisual.tintBg}
            tintFg={primaryVisual.tintFg}
            className="absolute inset-0"
          />
        )}

        {place.studentFriendly && (
          <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 font-body text-[11px] font-semibold text-navy">
            <GraduationCap size={12} />
            Student friendly
          </span>
        )}

        <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-navy/85 px-2.5 py-1 font-body text-[11px] font-medium text-white tabular-nums">
          <Clock size={12} />
          About {place.visitHours}h
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h3 className="font-heading text-base font-semibold text-navy">{place.name}</h3>
          <span
            className="text-sm font-light text-text-grey"
            style={{ fontFamily: '"Noto Sans Malayalam", var(--font-body)' }}
          >
            {place.nameMl}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {place.themes.map((theme) => {
            const visual = THEME_VISUALS[theme];
            const Icon = visual.icon;
            return (
              <span
                key={theme}
                className={cn(
                  "flex items-center gap-1 rounded-full px-2.5 py-1 font-body text-[11px] font-medium",
                  visual.tintBg,
                  visual.tintFg
                )}
              >
                <Icon size={11} />
                {THEME_LABELS[theme]}
              </span>
            );
          })}
        </div>

        {place.bestMonths.length > 0 && (
          <span className="flex items-center gap-1.5 font-body text-xs text-text-grey tabular-nums">
            <CalendarDays size={13} />
            Best: {monthRangeLabel(place.bestMonths)}
          </span>
        )}

        {place.notes && <p className="line-clamp-2 font-body text-sm text-text-grey">{place.notes}</p>}

        {internal && !place.verified && (
          <p className="font-body text-xs font-semibold uppercase tracking-wide text-orange">Unverified data</p>
        )}

        <div className="mt-auto flex flex-col gap-1.5 pt-1.5">
          {inCart ? (
            <>
              <span className="flex w-full items-center justify-center gap-1.5 rounded-full bg-mint px-5 py-2.5 font-body text-sm font-semibold text-navy">
                <Check size={15} />
                Added
              </span>
              <button
                type="button"
                onClick={onRemove}
                className="self-center font-body text-xs font-medium text-text-grey underline-offset-2 hover:text-navy hover:underline"
              >
                Remove
              </button>
            </>
          ) : (
            <Button variant="primary" size="sm" onClick={onAdd} className="w-full">
              Add to trip
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
