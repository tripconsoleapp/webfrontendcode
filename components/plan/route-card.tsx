import Image from "next/image";
import { CalendarDays, MapPin, Users, ArrowRight, Map as MapIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { getRouteImage, THEME_VISUALS } from "@/lib/plan/images";
import { FallbackVisual } from "@/components/plan/fallback-visual";
import { THEME_LABELS, TRIP_TYPE_LABELS, type Place, type Route } from "@/lib/plan/types";

interface RouteCardProps {
  route: Route;
  stops: Place[];
  suitsCurrentTripType: boolean;
  onUseRoute: () => void;
  onPreviewOnMap: () => void;
}

/** A ready route as a horizontal card — photo/fallback left, the stop
 *  strip and facts right. Used by the "Ready routes" tab. */
export function RouteCard({ route, stops, suitsCurrentTripType, onUseRoute, onPreviewOnMap }: RouteCardProps) {
  const imageUrl = getRouteImage(route.id);
  const primaryVisual = THEME_VISUALS[route.themes[0]];

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border bg-white sm:flex-row",
        suitsCurrentTripType ? "border-2 border-mint" : "border border-navy/10"
      )}
    >
      <div className="group relative h-44 w-full shrink-0 overflow-hidden sm:h-auto sm:w-[240px]">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={route.title}
            fill
            sizes="240px"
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
        {suitsCurrentTripType && (
          <Badge variant="mint" className="absolute left-3 top-3 normal-case tracking-normal">
            Suits your group
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h3 className="font-heading text-lg font-bold text-navy">{route.title}</h3>
          <span
            className="text-sm font-light text-text-grey"
            style={{ fontFamily: '"Noto Sans Malayalam", var(--font-body)' }}
          >
            {route.titleMl}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-body text-sm text-text-grey">
          <span className="flex items-center gap-1.5 tabular-nums">
            <CalendarDays size={14} />
            {route.days} {route.days === 1 ? "day" : "days"}
          </span>
          <span className="flex items-center gap-1.5 tabular-nums">
            <MapPin size={14} />
            {stops.length} {stops.length === 1 ? "stop" : "stops"}
          </span>
          <span className="flex flex-wrap items-center gap-1">
            <Users size={14} className="mr-0.5" />
            {route.tripTypes.map((t) => (
              <span key={t} className="rounded-full bg-navy/5 px-2 py-0.5 text-xs font-medium text-navy">
                {TRIP_TYPE_LABELS[t]}
              </span>
            ))}
          </span>
        </div>

        <div className="flex flex-wrap items-start gap-x-1 gap-y-2 pt-1">
          {stops.map((stop, i) => (
            <div key={stop.id} className="flex items-start">
              {i > 0 && <div className="mt-3 h-px w-5 shrink-0 bg-navy/20" />}
              <div className="flex w-[72px] flex-col items-center gap-1 text-center">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy font-body text-[11px] font-semibold text-white">
                  {i + 1}
                </span>
                <span className="line-clamp-2 font-body text-[11px] text-text-grey">{stop.name}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {route.themes.map((theme) => {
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

        {route.notes && <p className="line-clamp-2 font-body text-sm text-text-grey">{route.notes}</p>}

        <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
          <Button variant="primary" size="sm" onClick={onUseRoute} className="gap-1.5">
            Use this route
            <ArrowRight size={14} />
          </Button>
          <button
            type="button"
            onClick={onPreviewOnMap}
            className="flex items-center gap-1.5 font-body text-sm font-medium text-navy underline-offset-2 hover:underline"
          >
            <MapIcon size={14} />
            Preview on map
          </button>
        </div>
      </div>
    </div>
  );
}
