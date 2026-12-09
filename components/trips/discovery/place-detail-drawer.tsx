"use client";

import { useEffect } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check, Clock, Compass, IndianRupee, MapPin, Sun, X } from "lucide-react";
import { RouteMap } from "@/components/trips/route-map";
import { AddButton, IndicativeTag } from "./discovery-cards";

export interface RelatedPlaceRef {
  id: string;
  name: string;
  image: string;
}

export interface DiscoveryPlaceDetail {
  id: string;
  name: string;
  image: string;
  category: string;
  locationLabel: string;
  description: string;
  lat: number;
  lng: number;
  highlights?: string[];
  whyVisit?: string;
  distanceLabel?: string;
  recommendedDuration?: string;
  bestTimeToVisit?: string;
  indicativeCost?: string;
  demoNote?: string;
  relatedPlaces?: RelatedPlaceRef[];
}

export function PlaceDetailDrawer({
  open,
  place,
  added,
  pending,
  onClose,
  onAddToTrip,
  onDiscoverNearby,
  onSelectRelated,
}: {
  open: boolean;
  place: DiscoveryPlaceDetail | null;
  added: boolean;
  pending?: boolean;
  onClose: () => void;
  onAddToTrip: () => void;
  onDiscoverNearby?: () => void;
  onSelectRelated?: (id: string) => void;
}) {
  // Escape closes just this drawer, not the whole Discovery overlay behind
  // it — matches the back-button/breadcrumb behavior elsewhere in Discovery.
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && place && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[1200] flex items-end justify-center bg-navy/40 sm:items-center sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
          >
            <div className="relative h-56 w-full shrink-0 sm:h-64">
              <Image src={place.image} alt={place.name} fill sizes="672px" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-navy shadow-md transition-colors hover:bg-white"
              >
                <X size={16} />
              </button>
              <div className="absolute bottom-4 left-5 right-5">
                <span className="rounded-full bg-white/90 px-2.5 py-1 font-body text-[11px] font-semibold uppercase tracking-wide text-navy">
                  {place.category}
                </span>
                <h2 className="mt-2 font-heading text-2xl font-bold text-white">{place.name}</h2>
                <p className="flex items-center gap-1 font-body text-sm text-white/85">
                  <MapPin size={13} /> {place.locationLabel}
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              <div className="flex flex-col gap-5 p-5 sm:p-6">
                <p className="font-body text-sm text-text-grey">{place.description}</p>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {place.distanceLabel && (
                    <div className="rounded-xl bg-navy/[0.03] px-3 py-2.5">
                      <p className="flex items-center gap-1 font-body text-[11px] text-text-grey">Distance</p>
                      <p className="font-body text-sm font-semibold text-navy">{place.distanceLabel}</p>
                      <div className="mt-1">
                        <IndicativeTag />
                      </div>
                    </div>
                  )}
                  {place.recommendedDuration && (
                    <div className="rounded-xl bg-navy/[0.03] px-3 py-2.5">
                      <p className="flex items-center gap-1 font-body text-[11px] text-text-grey">
                        <Clock size={10} /> Duration
                      </p>
                      <p className="font-body text-sm font-semibold text-navy">{place.recommendedDuration}</p>
                    </div>
                  )}
                  {place.bestTimeToVisit && (
                    <div className="rounded-xl bg-navy/[0.03] px-3 py-2.5">
                      <p className="flex items-center gap-1 font-body text-[11px] text-text-grey">
                        <Sun size={10} /> Best time
                      </p>
                      <p className="font-body text-sm font-semibold text-navy">{place.bestTimeToVisit}</p>
                    </div>
                  )}
                  {place.indicativeCost && (
                    <div className="rounded-xl bg-navy/[0.03] px-3 py-2.5">
                      <p className="flex items-center gap-1 font-body text-[11px] text-text-grey">
                        <IndianRupee size={10} /> Cost
                      </p>
                      <p className="font-body text-sm font-semibold text-navy">{place.indicativeCost}</p>
                      <div className="mt-1">
                        <IndicativeTag />
                      </div>
                    </div>
                  )}
                </div>

                {place.highlights && place.highlights.length > 0 && (
                  <div>
                    <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
                      What you can see &amp; do
                    </p>
                    <ul className="mt-2 flex flex-col gap-1.5">
                      {place.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2 font-body text-sm text-navy">
                          <Check size={14} className="mt-0.5 shrink-0 text-navy/60" /> {h}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {place.whyVisit && (
                  <div className="rounded-xl bg-orange/5 px-4 py-3">
                    <p className="font-body text-xs font-semibold uppercase tracking-wide text-orange">
                      Why visit
                    </p>
                    <p className="mt-1 font-body text-sm text-navy/80">{place.whyVisit}</p>
                  </div>
                )}

                <div>
                  <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
                    Location
                  </p>
                  <div className="mt-2 h-48 overflow-hidden rounded-2xl">
                    <RouteMap
                      stops={[
                        {
                          id: place.id,
                          name: place.name,
                          district: place.locationLabel,
                          x: 0,
                          y: 0,
                          lat: place.lat,
                          lng: place.lng,
                        },
                      ]}
                      compact
                      showFitControl={false}
                    />
                  </div>
                </div>

                {place.relatedPlaces && place.relatedPlaces.length > 0 && onSelectRelated && (
                  <div>
                    <p className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
                      Nearby related places
                    </p>
                    <div className="mt-2 flex gap-3 overflow-x-auto pb-1">
                      {place.relatedPlaces.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => onSelectRelated(r.id)}
                          className="group flex w-36 shrink-0 flex-col overflow-hidden rounded-xl border border-navy/10 text-left transition-shadow hover:shadow-md"
                        >
                          <div className="relative h-20 w-full">
                            <Image
                              src={r.image}
                              alt={r.name}
                              fill
                              sizes="144px"
                              className="object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                          <p className="line-clamp-2 p-2 font-body text-xs font-semibold text-navy">{r.name}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {place.demoNote && (
                  <p className="font-body text-[11px] italic text-text-grey/80">{place.demoNote}</p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-navy/10 bg-white p-4 sm:p-5">
              {onDiscoverNearby ? (
                <button
                  type="button"
                  onClick={onDiscoverNearby}
                  className="flex items-center gap-1.5 font-body text-sm font-semibold text-navy underline underline-offset-2"
                >
                  <Compass size={14} /> Discover nearby
                </button>
              ) : (
                <span />
              )}
              <AddButton added={added} pending={pending} onAdd={onAddToTrip} />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function BackToResultsButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 font-body text-sm text-text-grey transition-colors hover:text-navy"
    >
      <ArrowLeft size={14} /> {label}
    </button>
  );
}
